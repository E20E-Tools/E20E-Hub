// Copies the design and content of an existing EA-Hub (the original Supabase-hosted site) into
// this self-hosted installation, so both look the same: site settings (theme, menu, logo,
// colours, texts), products, testimonials, partners, FAQ answers, contact and assistant
// settings, newsletter issues, and the library images (bucket library-assets).
//
// NOT copied: user accounts and roles, messages, requests, chats, bookings, visits, logs and
// any other personal records. Your self-hosted admin account stays as it is.
//
// The source is only read, inside a read-only transaction. Run it through
// selfhost/scripts/import-content.sh (Docker Compose), which asks for the values below.
//
//   SOURCE_DATABASE_URL      the original site's PostgreSQL connection string
//                            (Supabase: Connect → Session pooler)
//   SOURCE_SUPABASE_URL      https://<project>.supabase.co          (for the images)
//   SOURCE_SERVICE_ROLE_KEY  the project's service_role key          (for the images)
//
//   node selfhost/scripts/import-content.mjs [--dry-run]
import postgres from "postgres";
import { mkdir, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { databaseUrl, hostOf } from "./lib.mjs";

const DRY = process.argv.includes("--dry-run");
const log = (m) => console.log(`[import] ${m}`);
const fail = (m) => {
  console.error(`[import] ${m}`);
  process.exit(1);
};

// Design and content. Columns that point at user accounts are cleared (the accounts are not
// copied); keys encrypted with the original site's key would not work here, so they are cleared.
const TABLES = [
  { name: "site_settings" },
  { name: "products" },
  { name: "product_reviews" },
  { name: "testimonials" },
  { name: "affiliates" },
  { name: "faq_answers" },
  { name: "contact_settings" },
  { name: "ai_assistant_settings", clear: ["api_key", "key_changed_at"] },
  { name: "archy_work_policy" },
  { name: "newsletter_issues" },
  { name: "newsletter_editorial" },
];
const USER_COLUMNS = ["updated_by", "created_by", "owner", "owner_id", "user_id", "account_id"];
const BUCKET = "library-assets";

const sourceUrl = process.env.SOURCE_DATABASE_URL?.trim();
if (!sourceUrl) fail("SOURCE_DATABASE_URL is not set (see selfhost/scripts/import-content.sh)");
const targetUrl = databaseUrl({ admin: true });
if (hostOf(sourceUrl) === hostOf(targetUrl) && new URL(sourceUrl).pathname === new URL(targetUrl).pathname)
  fail("the source and the target are the same database");

const sslOff = /[?&]sslmode=disable\b/.test(sourceUrl);
const src = postgres(sourceUrl, {
  max: 1,
  ssl: sslOff ? false : "require",
  prepare: false, // Supabase poolers
  connect_timeout: 15,
  onnotice: () => {},
});
const dst = postgres(targetUrl, { max: 1, connect_timeout: 10, onnotice: () => {} });

const columns = async (sql, table) =>
  sql`
    select column_name, is_nullable = 'YES' as nullable,
           is_generated = 'ALWAYS' as generated, coalesce(identity_generation, '') as identity
      from information_schema.columns
     where table_schema = 'public' and table_name = ${table}
     order by ordinal_position`;

try {
  log(`source ${hostOf(sourceUrl)} (read only) → this installation${DRY ? " — dry run, nothing is written" : ""}`);

  // ---------- read everything from the source in one read-only transaction ----------
  const data = await src.begin("read only", async (tx) => {
    const out = { tables: [], objects: [] };
    for (const t of TABLES) {
      const cols = await columns(tx, t.name);
      if (!cols.length) {
        log(`${t.name}: not in the source, skipped`);
        continue;
      }
      const rows = await tx.unsafe(`select to_jsonb(t) as row from public."${t.name}" t`);
      out.tables.push({ ...t, sourceCols: cols.map((c) => c.column_name), rows: rows.map((r) => r.row) });
    }
    const hasStorage = await tx`select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'objects'`;
    if (hasStorage.length)
      out.objects = await tx`
        select name, coalesce(metadata->>'mimetype', '') as mimetype, coalesce((metadata->>'size')::bigint, 0) as size
          from storage.objects where bucket_id = ${BUCKET} order by name`;
    return out;
  });

  // ---------- write the tables ----------
  const summary = [];
  await dst.begin(async (tx) => {
    // Rows go in as they are: no triggers, and references to user accounts are cleared below.
    await tx`set local session_replication_role = replica`;
    for (const t of data.tables) {
      const target = await columns(tx, t.name);
      if (!target.length) {
        log(`${t.name}: not in this installation, skipped`);
        continue;
      }
      const usable = target.filter((c) => !c.generated && t.sourceCols.includes(c.column_name));
      const names = usable.map((c) => c.column_name);
      const clear = new Set([
        ...(t.clear ?? []),
        ...usable.filter((c) => c.nullable && USER_COLUMNS.includes(c.column_name)).map((c) => c.column_name),
      ]);
      const rows = t.rows.map((r) => {
        const o = { ...r };
        for (const c of clear) if (c in o) o[c] = null;
        return o;
      });
      summary.push(`${t.name}: ${rows.length} row(s)${DRY ? " would be copied" : " copied"}`);
      if (DRY) continue;
      const list = names.map((n) => `"${n}"`).join(", ");
      const overriding = usable.some((c) => c.identity === "ALWAYS") ? "overriding system value" : "";
      await tx.unsafe(`delete from public."${t.name}"`);
      for (let i = 0; i < rows.length; i += 200) {
        await tx.unsafe(
          `insert into public."${t.name}" (${list}) ${overriding}
           select ${list} from jsonb_populate_recordset(null::public."${t.name}", $1::text::jsonb)`,
          [JSON.stringify(rows.slice(i, i + 200))],
        );
      }
      // Serial/identity counters continue after the copied ids.
      for (const c of usable) {
        const [{ seq }] = await tx`select pg_get_serial_sequence(${`public."${t.name}"`}, ${c.column_name}) as seq`;
        if (seq)
          await tx.unsafe(
            `select setval('${seq}', greatest(coalesce((select max("${c.column_name}") from public."${t.name}"), 0), 1))`,
          );
      }
    }
  });
  for (const s of summary) log(s);

  // ---------- copy the library images ----------
  const objects = data.objects;
  const base = process.env.SOURCE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SOURCE_SERVICE_ROLE_KEY?.trim();
  if (!objects.length) log(`${BUCKET}: no files in the source`);
  else if (!base || !key) log(`${BUCKET}: ${objects.length} file(s) NOT copied — set SOURCE_SUPABASE_URL and SOURCE_SERVICE_ROLE_KEY`);
  else if ((process.env.STORAGE_BACKEND ?? "filesystem").toLowerCase() !== "filesystem")
    log(`${BUCKET}: ${objects.length} file(s) NOT copied — this tool writes to filesystem storage only (STORAGE_BACKEND=${process.env.STORAGE_BACKEND})`);
  else {
    const root = path.resolve(process.env.STORAGE_DIR?.trim() || "/data/storage");
    let copied = 0, kept = 0, bytes = 0;
    const failed = [];
    for (const o of objects) {
      const parts = String(o.name).split("/");
      if (parts.some((p) => !p || p === "." || p === ".." || p.includes("\\") || p.includes("\0"))) {
        failed.push(o.name);
        continue;
      }
      const file = path.resolve(root, BUCKET, ...parts);
      if (!file.startsWith(root + path.sep)) {
        failed.push(o.name);
        continue;
      }
      const existing = await stat(file).catch(() => null);
      if (existing && o.size && existing.size === Number(o.size)) {
        kept++;
      } else {
        if (DRY) {
          copied++;
          continue;
        }
        const res = await fetch(`${base}/storage/v1/object/authenticated/${BUCKET}/${parts.map(encodeURIComponent).join("/")}`, {
          headers: { authorization: `Bearer ${key}`, apikey: key },
          signal: AbortSignal.timeout(60_000),
        }).catch((e) => ({ ok: false, status: e.name }));
        if (!res.ok) {
          failed.push(`${o.name} (${res.status})`);
          continue;
        }
        const body = Buffer.from(await res.arrayBuffer());
        await mkdir(path.dirname(file), { recursive: true });
        const tmp = `${file}.${randomUUID()}.tmp`;
        await writeFile(tmp, body, { mode: 0o640 });
        await rename(tmp, file);
        bytes += body.length;
        copied++;
        o.size = body.length;
        o.mimetype ||= res.headers.get("content-type") ?? "application/octet-stream";
      }
      if (!DRY)
        await dst`
          insert into storage.objects (bucket_id, name, metadata)
          values (${BUCKET}, ${o.name}, ${dst.json({ mimetype: o.mimetype || "application/octet-stream", size: Number(o.size) })})
          on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`;
    }
    log(DRY
      ? `${BUCKET}: ${copied} file(s) would be copied, ${kept} already here`
      : `${BUCKET}: ${copied} file(s) copied (${(bytes / 1048576).toFixed(1)} MB), ${kept} already here${failed.length ? `, ${failed.length} failed` : ""}`);
    for (const f of failed.slice(0, 20)) log(`  failed: ${f}`);
    if (failed.length) process.exitCode = 2;
  }
  log(DRY ? "dry run finished: nothing was changed" : "done — restart the app to clear its cache (docker compose restart app)");
} catch (e) {
  console.error(`[import] failed: ${e.message}`);
  process.exitCode = 1;
} finally {
  await src.end({ timeout: 5 }).catch(() => {});
  await dst.end({ timeout: 5 }).catch(() => {});
}
