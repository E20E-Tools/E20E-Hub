import { db } from "../server/db";
import type { BlobStore } from "../server/blobs";

/**
 * Neon / Vercel: serverless functions have no persistent disk, so file bytes live in Postgres
 * (selfhost.object_bytes, created by selfhost/db/95-neon.sql). Metadata and the storage RLS
 * policies stay in storage.objects exactly as with the other backends (storage.ts).
 *
 * The table has no foreign key to storage.objects on purpose: storage.ts writes the bytes on
 * another connection while the metadata insert is still uncommitted. It lives in the
 * `selfhost` schema, which the API roles cannot reach, and is read only by the login role.
 */
type Row = { data: Buffer };

export const postgresStore: BlobStore = {
  async put(bucket, key, data, contentType) {
    await db().unsafe(
      `insert into selfhost.object_bytes (bucket_id, name, data, content_type)
       values ($1, $2, $3, $4)
       on conflict (bucket_id, name) do update
         set data = excluded.data, content_type = excluded.content_type, updated_at = now()`,
      [bucket, key, data, contentType],
    );
  },
  async get(bucket, key) {
    const rows = await db().unsafe<Row[]>(
      "select data from selfhost.object_bytes where bucket_id = $1 and name = $2",
      [bucket, key],
    );
    return rows[0] ? Buffer.from(rows[0].data) : null;
  },
  async open(bucket, key) {
    const bytes = await postgresStore.get(bucket, key);
    if (!bytes) return null;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(bytes));
        controller.close();
      },
    });
    return { body, size: bytes.length };
  },
  async remove(bucket, key) {
    await db().unsafe(
      "delete from selfhost.object_bytes where bucket_id = $1 and name = $2",
      [bucket, key],
    );
  },
};
