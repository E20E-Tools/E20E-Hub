// Copies E20E-Hub's data from Supabase into a Neon database prepared by scripts/neon/setup.mjs.
// Re-runnable: every run replaces the target's data in ONE transaction (all or nothing).
//
//   node scripts/neon/copy-from-supabase.mjs            plan only (default): reads, writes nothing
//   node scripts/neon/copy-from-supabase.mjs --apply    copies, verifies counts, then commits
//
// Environment (values are never printed):
//   SUPABASE_DB_URL              source Postgres, direct connection as `postgres`
//                                (the value of POSTGRES_URL_NON_POOLING in Vercel). Read only.
//   SUPABASE_URL                 https://<ref>.supabase.co, for the file bytes (Storage API)
//   SUPABASE_SERVICE_ROLE_KEY    or SUPABASE_SECRET_KEY: reads private buckets
//   NEON_DATABASE_URL_UNPOOLED   target (direct endpoint)
//
// What is copied: every table of `public` and `ea_trials` that exists on both sides,
// auth.users (same ids, password hashes kept: bcrypt is accepted and upgraded at sign-in),
// storage.buckets, storage.objects (metadata) and each object's bytes into selfhost.object_bytes.
// Not copied: sessions (auth.refresh_tokens: everyone signs in again), migration history.
// Columns are matched by name; columns only one side has are listed and skipped.
// Triggers are switched off during the copy (no audit rows, no realtime entries).
import postgres from "postgres";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hostOf } from "../../selfhost/scripts/lib.mjs";

const log = (msg) => console.log(`[copy] ${msg}`);
export const COPIED_SCHEMAS = ["public", "ea_trials"];
export const EXTRA_TABLES = [
  "auth.users",
  "storage.buckets",
  "storage.objects",
];
const BATCH = 500;

export const qi = (name) => `"${String(name).replace(/"/g, '""')}"`;
export const qt = (key) => key.split(".").map(qi).join(".");

/** Dependency order (referenced tables first). Self references are allowed; cycles are not. */
export function topoOrder(tables, edges) {
  const set = new Set(tables);
  const deps = new Map(tables.map((t) => [t, new Set()]));
  for (const { from, to } of edges)
    if (from !== to && set.has(from) && set.has(to)) deps.get(from).add(to);
  const out = [];
  const state = new Map();
  const visit = (t, path) => {
    if (state.get(t) === 2) return;
    if (state.get(t) === 1)
      throw new Error(
        `foreign keys form a cycle: ${[...path, t].join(" -> ")}`,
      );
    state.set(t, 1);
    for (const d of [...deps.get(t)].sort()) visit(d, [...path, t]);
    state.set(t, 2);
    out.push(t);
  };
  for (const t of [...tables].sort()) visit(t, []);
  return out;
}

/** Columns to copy: present on both sides and writable on the target. */
export function columnPlan(sourceCols, targetCols) {
  const src = new Set(sourceCols);
  const writable = targetCols.filter((c) => !c.generated).map((c) => c.name);
  return {
    copy: writable.filter((c) => src.has(c)),
    onlySource: sourceCols.filter((c) => !targetCols.some((t) => t.name === c)),
    onlyTarget: writable.filter((c) => !src.has(c)),
  };
}

/** Request for one object's bytes from the Supabase Storage API (service key). */
export function storageRequest(base, key, bucket, name) {
  const path = name.split("/").map(encodeURIComponent).join("/");
  const headers = { apikey: key };
  // New opaque keys (sb_secret_…) are not JWTs: apikey only.
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
  return {
    url: `${base.replace(/\/+$/, "")}/storage/v1/object/${encodeURIComponent(bucket)}/${path}`,
    headers,
  };
}

export const SUPABASE_URL_PATTERN = "%supabase.co%";

async function tablesOf(sql) {
  const rows = await sql`
    select n.nspname as schema, c.relname as name
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and n.nspname = any(${COPIED_SCHEMAS})
    order by 1, 2`;
  return rows.map((r) => `${r.schema}.${r.name}`);
}

async function columnsOf(sql, key) {
  const [schema, name] = key.split(".");
  return sql`
    select a.attname as name, (a.attgenerated <> '' ) as generated,
           a.attidentity = 'a' as always_identity, format_type(a.atttypid, a.atttypmod) as type
    from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = ${schema} and c.relname = ${name} and a.attnum > 0 and not a.attisdropped
    order by a.attnum`;
}

async function foreignKeys(sql) {
  const rows = await sql`
    select fn.nspname || '.' || f.relname as from, tn.nspname || '.' || t.relname as to
    from pg_constraint k
    join pg_class f on f.oid = k.conrelid join pg_namespace fn on fn.oid = f.relnamespace
    join pg_class t on t.oid = k.confrelid join pg_namespace tn on tn.oid = t.relnamespace
    where k.contype = 'f'`;
  return rows.map((r) => ({ from: r.from, to: r.to }));
}

const countOf = async (sql, key) =>
  Number(
    (await sql.unsafe(`select count(*)::bigint as n from ${qt(key)}`))[0].n,
  );

export async function plan(source, target) {
  const sourceTables = new Set([...(await tablesOf(source)), ...EXTRA_TABLES]);
  const targetTables = [...(await tablesOf(target)), ...EXTRA_TABLES];
  const shared = targetTables.filter((t) => sourceTables.has(t));
  const missingInSource = targetTables.filter((t) => !sourceTables.has(t));
  const missingInTarget = [...sourceTables].filter(
    (t) => !targetTables.includes(t),
  );
  const fks = await foreignKeys(target);
  const order = topoOrder(shared, fks);
  const tables = [];
  for (const key of order) {
    const targetCols = await columnsOf(target, key);
    const sourceCols = (await columnsOf(source, key)).map((c) => c.name);
    const columns = columnPlan(sourceCols, targetCols);
    tables.push({
      key,
      ...columns,
      // A table that references itself is inserted in one statement (the check runs at its end).
      selfRef: fks.some((f) => f.from === key && f.to === key),
      overriding: targetCols.some((c) => c.always_identity),
      textColumns: targetCols
        .filter((c) => columns.copy.includes(c.name))
        .filter((c) =>
          /^(text|character varying.*|jsonb|json|text\[\])$/.test(c.type),
        )
        .map((c) => c.name),
      sourceRows: await countOf(source, key),
    });
  }
  return { tables, missingInSource, missingInTarget };
}

async function fetchBytes(env, objects, fetchImpl = fetch) {
  const base = env.SUPABASE_URL?.trim();
  const key = (
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!base || !key)
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are needed for the file bytes",
    );
  const out = [];
  for (const o of objects) {
    const { url, headers } = storageRequest(base, key, o.bucket_id, o.name);
    const res = await fetchImpl(url, { headers });
    if (!res.ok)
      throw new Error(`file ${o.bucket_id}/${o.name}: HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    const expected = Number(o.metadata?.size ?? data.length);
    if (expected !== data.length)
      throw new Error(
        `file ${o.bucket_id}/${o.name}: ${data.length} bytes, metadata says ${expected}`,
      );
    out.push({
      ...o,
      data,
      contentType: o.metadata?.mimetype ?? res.headers.get("content-type"),
    });
  }
  return out;
}

/** Copies everything inside one target transaction. Returns the verification report. */
export async function copy(
  source,
  target,
  env = process.env,
  { fetchImpl = fetch } = {},
) {
  const [{ bypass }] =
    await source`select rolbypassrls as bypass from pg_roles where rolname = current_user`;
  if (!bypass)
    log(
      "warning: the source role does not bypass RLS; counts may be incomplete",
    );
  const p = await plan(source, target);
  report(p);
  // A consistent snapshot of the source for the whole read.
  const rows = new Map();
  let objects = [];
  await source.begin(
    "isolation level repeatable read read only",
    async (tx) => {
      for (const t of p.tables) {
        const cols = t.copy.map(qi).join(", ");
        const data = await tx.unsafe(
          `select coalesce(json_agg(r), '[]'::json)::text as rows from (select ${cols} from ${qt(t.key)}) r`,
        );
        rows.set(t.key, JSON.parse(data[0].rows));
      }
      objects =
        await tx`select bucket_id, name, metadata from storage.objects order by bucket_id, name`;
    },
  );
  log(`downloading ${objects.length} file(s) from Supabase Storage …`);
  const files = await fetchBytes(env, objects, fetchImpl);
  const result = await target.begin(async (tx) => {
    const all = [
      ...p.tables.map((t) => qt(t.key)),
      "selfhost.object_bytes",
      "selfhost.realtime_changes",
    ];
    await tx.unsafe(`truncate ${all.join(", ")} restart identity cascade`);
    for (const t of p.tables)
      await tx.unsafe(`alter table ${qt(t.key)} disable trigger user`);
    for (const t of p.tables) {
      const list = rows.get(t.key);
      const cols = t.copy.map(qi).join(", ");
      const step = t.selfRef ? Math.max(1, list.length) : BATCH;
      for (let i = 0; i < list.length; i += step) {
        await tx.unsafe(
          `insert into ${qt(t.key)} (${cols}) ${t.overriding ? "overriding system value" : ""}
           select ${cols} from jsonb_populate_recordset(null::${qt(t.key)}, $1::text::jsonb)`,
          [JSON.stringify(list.slice(i, i + step))],
        );
      }
    }
    for (const f of files)
      await tx.unsafe(
        "insert into selfhost.object_bytes (bucket_id, name, data, content_type) values ($1, $2, $3, $4)",
        [f.bucket_id, f.name, f.data, f.contentType],
      );
    for (const t of p.tables)
      await tx.unsafe(`alter table ${qt(t.key)} enable trigger user`);
    // Sequences behind serial / identity columns continue after the copied values.
    const seqs = await tx.unsafe(`
      select n.nspname || '.' || c.relname as tbl, a.attname as col,
             pg_get_serial_sequence(quote_ident(n.nspname) || '.' || quote_ident(c.relname), a.attname) as seq
      from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
        and n.nspname in ('public', 'ea_trials', 'auth', 'storage')
        and pg_get_serial_sequence(quote_ident(n.nspname) || '.' || quote_ident(c.relname), a.attname) is not null`);
    for (const s of seqs)
      await tx.unsafe(
        `select setval($1::regclass, coalesce((select max(${qi(s.col)}) from ${qt(s.tbl)}), 1), (select count(*) > 0 from ${qt(s.tbl)}))`,
        [s.seq],
      );
    // Verify before committing: any difference rolls the whole copy back.
    const counts = [];
    for (const t of p.tables)
      counts.push({
        table: t.key,
        source: t.sourceRows,
        target: await countOf(tx, t.key),
      });
    const [{ n: bytes }] =
      await tx`select count(*)::int as n from selfhost.object_bytes`;
    counts.push({
      table: "selfhost.object_bytes",
      source: objects.length,
      target: bytes,
    });
    const bad = counts.filter((c) => c.source !== c.target);
    if (bad.length)
      throw new Error(
        `row counts differ: ${bad.map((c) => `${c.table} ${c.source}≠${c.target}`).join(", ")}`,
      );
    return {
      counts,
      sequences: seqs.length,
      urls: await supabaseUrls(tx, p.tables),
    };
  });
  return { ...result, plan: p };
}

/** Rows that still hold an absolute *.supabase.co address (stored links to move by hand). */
export async function supabaseUrls(sql, tables) {
  const hits = [];
  for (const t of tables)
    for (const col of t.textColumns) {
      const [{ n }] = await sql.unsafe(
        `select count(*)::int as n from ${qt(t.key)} where ${qi(col)}::text ilike $1`,
        [SUPABASE_URL_PATTERN],
      );
      if (n) hits.push({ table: t.key, column: col, rows: n });
    }
  return hits;
}

function report(p) {
  for (const t of p.tables) {
    log(`${t.key}: ${t.sourceRows} row(s), ${t.copy.length} column(s)`);
    if (t.onlySource.length)
      log(`  skipped (source only): ${t.onlySource.join(", ")}`);
    if (t.onlyTarget.length)
      log(`  left to defaults (target only): ${t.onlyTarget.join(", ")}`);
  }
  if (p.missingInSource.length)
    log(
      `target tables with no source (left empty): ${p.missingInSource.join(", ")}`,
    );
  if (p.missingInTarget.length)
    log(
      `source tables not in the target (not copied): ${p.missingInTarget.join(", ")}`,
    );
}

export function connect(raw, what) {
  if (!raw?.trim()) throw new Error(`${what} is not set`);
  const url = new URL(raw.trim());
  url.searchParams.delete("channel_binding");
  if (url.hostname.includes("-pooler.") || url.port === "6543")
    throw new Error(`${what}: use a direct (unpooled) connection`);
  return postgres(url.href, {
    max: 1,
    onnotice: () => {},
    connect_timeout: 30,
    prepare: false,
  });
}

async function main() {
  const apply = process.argv.includes("--apply");
  const source = connect(process.env.SUPABASE_DB_URL, "SUPABASE_DB_URL");
  const target = connect(
    process.env.NEON_DATABASE_URL_UNPOOLED,
    "NEON_DATABASE_URL_UNPOOLED",
  );
  try {
    log(
      `source ${hostOf(process.env.SUPABASE_DB_URL)} → target ${hostOf(process.env.NEON_DATABASE_URL_UNPOOLED)}`,
    );
    if (!apply) {
      const p = await plan(source, target);
      report(p);
      const [{ n }] =
        await source`select count(*)::int as n from storage.objects`;
      log(`${n} file(s) would be downloaded from Supabase Storage`);
      log(`stored supabase.co addresses in the source:`);
      for (const h of await supabaseUrls(source, p.tables))
        log(`  ${h.table}.${h.column}: ${h.rows} row(s)`);
      log("plan only; nothing was written. Run again with --apply to copy.");
      return;
    }
    const r = await copy(source, target);
    for (const c of r.counts) log(`verified ${c.table}: ${c.target} row(s)`);
    log(`${r.sequences} sequence(s) moved past the copied ids`);
    if (r.urls.length) {
      log(
        "rows that still contain absolute supabase.co addresses (fix after cutover):",
      );
      for (const h of r.urls) log(`  ${h.table}.${h.column}: ${h.rows} row(s)`);
    } else log("no absolute supabase.co addresses stored in the copied rows");
    log("done (committed)");
  } finally {
    await source.end({ timeout: 5 });
    await target.end({ timeout: 5 });
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main().catch((error) => {
    console.error(
      `[copy] failed, nothing was committed: ${error?.message ?? error}`,
    );
    process.exitCode = 1;
  });
}
