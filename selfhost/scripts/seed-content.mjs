// Built-in design and content: on the first setup of a new database, migrate.mjs loads the
// content package in selfhost/content (site settings — theme, menu, logo, colours, texts —
// products, testimonials, partners, FAQ answers) into PostgreSQL, so a new installation looks
// like e20e.tools from the start. Its images are served from the package until an admin
// replaces them (see src/selfhost/server/blobs.ts). Nothing is loaded into an existing
// installation, and SEED_CONTENT=false turns it off.
//
//   selfhost/content/content.json                  { format: 1, tables: { <table>: [rows] } }
//   selfhost/content/files/<bucket>/<path>         images referenced by those rows
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CONTENT_TABLES = [
  "site_settings",
  "products",
  "product_reviews",
  "testimonials",
  "affiliates",
  "faq_answers",
  "archy_work_policy",
];

export const contentDir = () =>
  path.resolve(process.env.CONTENT_DIR?.trim() || fileURLToPath(new URL("../content/", import.meta.url)));

const off = (v) => ["0", "false", "no", "off"].includes(String(v ?? "").trim().toLowerCase());

async function listFiles(dir, prefix = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listFiles(path.join(dir, entry.name), rel)));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml", ".avif": "image/avif", ".mp4": "video/mp4", ".pdf": "application/pdf" };

/**
 * Loads the package when `fresh` (the database had no migrations before this run).
 * Returns a short description for the log.
 */
export async function seedContent(sql, { fresh, contactEmail } = {}) {
  if (off(process.env.SEED_CONTENT)) return "skipped (SEED_CONTENT=false)";
  // force: replace the site settings, products and partners of an EXISTING installation with
  // the package (run once on purpose: docs/en/deploy-docker.md). Accounts and data stay.
  const force = String(process.env.SEED_CONTENT ?? "").trim().toLowerCase() === "force";
  await sql`create table if not exists selfhost.content_seed (id boolean primary key default true check (id), loaded_at timestamptz not null default now(), note text not null)`;
  if (force) await sql`delete from selfhost.content_seed`;
  const [done] = await sql`select note from selfhost.content_seed`;
  if (done) return `already handled (${done.note})`;
  if (!fresh && !force) {
    await sql`insert into selfhost.content_seed (note) values ('existing installation: kept its own content')`;
    return "existing installation: its own content is kept";
  }
  const dir = contentDir();
  let pkg;
  try {
    pkg = JSON.parse(await readFile(path.join(dir, "content.json"), "utf8"));
  } catch {
    return "no content package: default design";
  }
  if (pkg.format !== 1 || typeof pkg.tables !== "object") throw new Error("content.json: unknown format");

  const counts = [];
  await sql.begin(async (tx) => {
    // Skip triggers and reference checks when allowed (superuser). Managed PostgreSQL ("owner
    // mode") does not allow it; a new database has no rows referring to this content anyway.
    await tx.savepoint((sp) => sp`set local session_replication_role = replica`).catch(() => {});
    for (const table of CONTENT_TABLES) {
      const rows = pkg.tables[table];
      if (!Array.isArray(rows)) continue;
      const cols = await tx`
        select column_name from information_schema.columns
         where table_schema = 'public' and table_name = ${table} and is_generated <> 'ALWAYS'
         order by ordinal_position`;
      if (!cols.length) continue;
      const present = new Set(rows.flatMap((r) => Object.keys(r)));
      const names = cols.map((c) => c.column_name).filter((c) => present.has(c));
      const unknown = [...present].filter((c) => !names.includes(c));
      if (unknown.length) counts.push(`${table}: columns not in this version, skipped: ${unknown.join(", ")}`);
      const list = names.map((n) => `"${n}"`).join(", ");
      // A new database: the package replaces the default rows. An existing one (force): rows
      // are added and updated by id, nothing is deleted (other tables refer to products, e.g.
      // newsletter alerts, and would lose rows by cascade).
      const merge = !fresh && names.includes("id");
      if (!merge) await tx.unsafe(`delete from public."${table}"`);
      const updates = names.filter((n) => n !== "id").map((n) => `"${n}" = excluded."${n}"`);
      const conflict = merge ? ` on conflict ("id") do ${updates.length ? `update set ${updates.join(", ")}` : "nothing"}` : "";
      for (let i = 0; i < rows.length; i += 200)
        await tx.unsafe(
          `insert into public."${table}" (${list}) overriding system value
           select ${list} from jsonb_populate_recordset(null::public."${table}", $1::text::jsonb)${conflict}`,
          [JSON.stringify(rows.slice(i, i + 200))],
        );
      counts.push(`${table} ${rows.length}`);
    }
    // Files: metadata rows, so the storage layer lists and serves them (bytes come from the package).
    const filesRoot = path.join(dir, "files");
    for (const bucket of await readdir(filesRoot).catch(() => [])) {
      for (const name of await listFiles(path.join(filesRoot, bucket))) {
        const size = (await stat(path.join(filesRoot, bucket, ...name.split("/")))).size;
        const mimetype = TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";
        await tx`
          insert into storage.objects (bucket_id, name, metadata)
          values (${bucket}, ${name}, ${JSON.stringify({ mimetype, size, seeded: true })}::jsonb)
          on conflict (bucket_id, name) do nothing`;
      }
    }
    if (contactEmail) {
      const updated = await tx`update public.contact_settings set recipient_email = ${contactEmail}`;
      if (!updated.count) await tx`insert into public.contact_settings (recipient_email) values (${contactEmail})`;
      const [col] = await tx`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'contact_settings' and column_name = 'public_email'`;
      if (col) await tx`update public.contact_settings set public_email = ${contactEmail}`;
    }
    await tx`insert into selfhost.content_seed (note) values (${`loaded ${pkg.source ?? "content package"}`})`;
  });
  return `loaded the built-in design and content (${counts.join(", ")})`;
}
