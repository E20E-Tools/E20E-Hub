import { blobStore } from "./blobs";
import { asRole, SERVICE, type Tx } from "./db";
import { safeObjectPath } from "./storage";

/**
 * Site content export / import for administrators (Settings → Application health):
 *   GET  /api/selfhost/content/export   → one JSON file (format 1, the same as
 *                                         selfhost/content/content.json) plus the images it uses
 *   POST /api/selfhost/content/import   ← that file, from this or another installation
 *
 * Only public site content travels: the columns below of site settings, products, partner
 * pages and testimonials, and the files of the public "library-assets" bucket those rows
 * point to. Never accounts, messages, requests, keys or private settings.
 *
 * Import adds and updates rows by their id; it deletes nothing, because other tables refer to
 * products (newsletter alerts, reviews) and would lose rows by cascade.
 */

export const CONTENT_COLUMNS: Record<string, readonly string[]> = {
  site_settings: [
    "id",
    "display_title",
    "arabic_title",
    "description",
    "logo_url",
    "heading_font",
    "body_font",
    "colors",
    "categories",
    "footer_text",
    "description_en",
    "categories_en",
    "display_title_en",
    "footer_text_en",
    "navigation_items",
    "tagline",
    "tagline_en",
    "nav_style",
    "motion_enabled",
    "motion_speed",
    "motion_direction",
    "image_fit",
    "image_brightness",
    "image_contrast",
    "image_saturation",
    "image_sharpen",
    "mobile_nav_style",
    "feature_flags",
    "feature_details",
    "contact_info",
    "design_theme",
    "footer_links",
    "theme_customizations",
    "terms_content",
    "archy_greeting",
  ],
  products: [
    "id",
    "name",
    "category",
    "label",
    "description",
    "overview",
    "features",
    "url",
    "keywords",
    "coming_soon",
    "image_url",
    "image_alt",
    "sort_order",
    "version",
    "whats_new",
    "label_en",
    "description_en",
    "overview_en",
    "features_en",
    "image_alt_en",
    "whats_new_en",
    "github_url",
    "publication_date",
    "beneficiary_details",
    "services_enabled",
  ],
  affiliates: [
    "id",
    "title_ar",
    "title_en",
    "description_ar",
    "description_en",
    "image_url",
    "url",
    "sort_order",
  ],
  testimonials: [
    "id",
    "name",
    "role_ar",
    "role_en",
    "organization_ar",
    "organization_en",
    "quote_ar",
    "quote_en",
    "image_url",
    "sort_order",
    "published",
  ],
};

export const FILES_BUCKET = "library-assets";
/** Limits of one file: total image bytes, and the request body of an import (base64 + rows). */
export const MAX_FILES_BYTES = 40 * 1024 * 1024;
export const MAX_IMPORT_BYTES = 64 * 1024 * 1024;

export type ContentFile = {
  format: 1;
  source: string;
  exported_at?: string;
  tables: Record<string, Record<string, unknown>[]>;
  files?: {
    bucket: string;
    name: string;
    content_type: string;
    data: string;
  }[];
};

/** File types a content file may carry (no SVG: it can contain scripts). */
const IMAGE_TYPES =
  /^(image\/(png|jpeg|webp|gif|avif)|video\/mp4|application\/pdf)$/;

const ident = (s: string) => `"${s.replace(/"/g, '""')}"`;

async function existingColumns(tx: Tx, table: string): Promise<string[]> {
  const rows = await tx.unsafe<{ column_name: string }[]>(
    `select column_name from information_schema.columns
      where table_schema = 'public' and table_name = $1 and is_generated <> 'ALWAYS'`,
    [table],
  );
  const have = new Set(rows.map((r) => r.column_name));
  return (CONTENT_COLUMNS[table] ?? []).filter((c) => have.has(c));
}

/** Every string inside the rows (paths are stored in text columns and inside JSON settings). */
function strings(v: unknown, out: Set<string>): Set<string> {
  if (typeof v === "string") {
    if (v.length <= 1024)
      out.add(v.replace(/^\/+/, "").replace(/^library-assets\//, ""));
  } else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === "object")
    for (const x of Object.values(v)) strings(x, out);
  return out;
}

export async function exportContent(source: string): Promise<ContentFile> {
  return asRole(SERVICE, async (tx) => {
    const tables: ContentFile["tables"] = {};
    for (const table of Object.keys(CONTENT_COLUMNS)) {
      const cols = await existingColumns(tx, table);
      if (!cols.length) continue;
      const order = cols.includes("sort_order")
        ? ` order by "sort_order", "id"`
        : ` order by "id"`;
      tables[table] = await tx.unsafe<Record<string, unknown>[]>(
        `select ${cols.map(ident).join(", ")} from public.${ident(table)}${order}`,
      );
    }
    const names = [...strings(tables, new Set())].filter(
      (n) => safeObjectPath(n) === n,
    );
    const objects = names.length
      ? await tx.unsafe<
          { name: string; metadata: { mimetype?: string } | null }[]
        >(
          `select name, metadata from storage.objects where bucket_id = $1 and name = any($2::text[]) order by name`,
          [FILES_BUCKET, names],
        )
      : [];
    const files: NonNullable<ContentFile["files"]> = [];
    let total = 0;
    for (const o of objects) {
      const type = o.metadata?.mimetype || "application/octet-stream";
      if (!IMAGE_TYPES.test(type)) continue; // e.g. SVG: not imported elsewhere either
      const data = await blobStore().get(FILES_BUCKET, o.name);
      if (!data) continue;
      total += data.length;
      if (total > MAX_FILES_BYTES)
        throw new Error("the images are larger than 40 MB together");
      files.push({
        bucket: FILES_BUCKET,
        name: o.name,
        content_type: type,
        data: Buffer.from(data).toString("base64"),
      });
    }
    return {
      format: 1,
      source,
      exported_at: new Date().toISOString(),
      tables,
      files,
    };
  });
}

/** Checks a file before anything is written; returns the problem, or null. */
export function checkContentFile(pkg: unknown): string | null {
  const p = pkg as Partial<ContentFile> | null;
  if (
    !p ||
    typeof p !== "object" ||
    p.format !== 1 ||
    !p.tables ||
    typeof p.tables !== "object"
  )
    return "not an E20E-Hub content file (format 1)";
  for (const [table, rows] of Object.entries(p.tables)) {
    if (!(table in CONTENT_COLUMNS)) continue;
    if (
      !Array.isArray(rows) ||
      rows.some((r) => !r || typeof r !== "object" || Array.isArray(r))
    )
      return `${table}: rows must be objects`;
    if (rows.some((r) => !("id" in r)))
      return `${table}: every row needs an id`;
  }
  if (
    p.tables["site_settings"] &&
    (p.tables["site_settings"] as unknown[]).length > 1
  )
    return "site_settings: one row only";
  let total = 0;
  for (const f of p.files ?? []) {
    if (!f || f.bucket !== FILES_BUCKET)
      return `files: only the ${FILES_BUCKET} bucket`;
    if (typeof f.name !== "string" || safeObjectPath(f.name) !== f.name)
      return `files: invalid name`;
    if (typeof f.content_type !== "string" || !IMAGE_TYPES.test(f.content_type))
      return `files: ${f.name}: type ${String(f.content_type)} is not allowed`;
    if (typeof f.data !== "string") return `files: ${f.name}: no data`;
    total += Math.floor((f.data.length * 3) / 4);
  }
  if (total > MAX_FILES_BYTES) return "files: larger than 40 MB together";
  return null;
}

/** Adds and updates rows (by id) and files. Deletes nothing. Returns a short report. */
export async function importContent(
  pkg: ContentFile,
  ownerId: string | null,
): Promise<string[]> {
  const problem = checkContentFile(pkg);
  if (problem) throw Object.assign(new Error(problem), { status: 400 });
  const report: string[] = [];
  await asRole(SERVICE, async (tx) => {
    for (const table of Object.keys(CONTENT_COLUMNS)) {
      const rows = pkg.tables[table];
      if (!Array.isArray(rows) || !rows.length) continue;
      const cols = await existingColumns(tx, table);
      const present = new Set(rows.flatMap((r) => Object.keys(r)));
      const use = cols.filter((c) => present.has(c));
      const skipped = [...present].filter((c) => !use.includes(c));
      const list = use.map(ident).join(", ");
      const updates = use
        .filter((c) => c !== "id")
        .map((c) => `${ident(c)} = excluded.${ident(c)}`);
      const onConflict = updates.length
        ? `do update set ${updates.join(", ")}`
        : "do nothing";
      for (let i = 0; i < rows.length; i += 200) {
        const chunk = rows
          .slice(i, i + 200)
          .map((r) => Object.fromEntries(use.map((c) => [c, r[c]])));
        await tx.unsafe(
          `insert into public.${ident(table)} (${list})
           select ${list} from jsonb_populate_recordset(null::public.${ident(table)}, $1::text::jsonb)
           on conflict ("id") ${onConflict}`,
          [JSON.stringify(chunk)],
        );
      }
      report.push(
        `${table}: ${rows.length}${skipped.length ? ` (ignored: ${skipped.join(", ")})` : ""}`,
      );
    }
    let files = 0;
    for (const f of pkg.files ?? []) {
      const data = Buffer.from(f.data, "base64");
      const metadata = {
        mimetype: f.content_type,
        size: data.length,
        cacheControl: "max-age=3600",
        lastModified: new Date().toISOString(),
      };
      await tx.unsafe(
        `insert into storage.objects (bucket_id, name, owner, owner_id, metadata)
         values ($1, $2, $3::uuid, $3, $4::text::jsonb)
         on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`,
        [FILES_BUCKET, f.name, ownerId, JSON.stringify(metadata)],
      );
      await blobStore().put(FILES_BUCKET, f.name, data, f.content_type);
      files++;
    }
    if (files) report.push(`files: ${files}`);
  });
  return report;
}
