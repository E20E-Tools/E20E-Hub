import { db, type RequestAuth } from "../server/db";
import { executeSpec } from "../server/execute";
import type { Filter } from "../supabase-js/spec";

/**
 * Realtime "postgres_changes" for serverless hosts (Vercel + Neon). A long-lived LISTEN is not
 * possible there, so a trigger (selfhost/db/95-neon.sql) writes every change of the
 * supabase_realtime tables to selfhost.realtime_changes, and each Server-Sent-Events stream
 * polls that log for a short while, then ends; the browser client (supabase-js/browser.ts)
 * reconnects about a second later. As in the fork's realtime.ts, every changed row is read
 * again *as the subscriber*, so RLS decides what each browser may see.
 *
 * The browser sends no cursor, so each stream starts by replaying the last REPLAY_SECONDS of
 * the log (covering the reconnect gap) and then delivers each log entry once. A row may
 * therefore arrive twice across two streams; E20E-Hub's handlers are idempotent (they refetch,
 * or skip a message id they already have).
 */

export type Subscription = {
  id: number;
  event: "INSERT" | "UPDATE" | "DELETE" | "*";
  schema: string;
  table: string;
  filter?: string;
};

type Change = {
  id: string;
  schema: string;
  table: string;
  type: "INSERT" | "UPDATE" | "DELETE";
  row_id: string | null;
};

const num = (name: string, fallback: number) =>
  Math.max(1, Number(process.env[name] ?? fallback) || fallback);

export const realtimeTiming = () => ({
  pollMs: num("REALTIME_POLL_MS", 2000),
  streamSeconds: num("REALTIME_STREAM_SECONDS", 25),
  replaySeconds: num("REALTIME_REPLAY_SECONDS", 15),
});

const SIMPLE_FILTER =
  /^([A-Za-z_][A-Za-z0-9_]*)=(eq|neq|gt|gte|lt|lte)\.(.*)$/s;

function filterOf(sub: Subscription): Filter[] | null {
  if (!sub.filter) return [];
  const m = SIMPLE_FILTER.exec(sub.filter);
  if (!m) return null;
  return [{ kind: "op", column: m[1]!, op: m[2] as "eq", value: m[3]! }];
}

/** Log entries of the last `seconds` for these tables (read by the login role, not the API roles). */
async function recentChanges(
  tables: string[],
  seconds: number,
): Promise<Change[]> {
  return db().unsafe<Change[]>(
    `select id::text as id, schema_name as schema, table_name as table, op as type, row_id
       from selfhost.realtime_changes
      where changed_at > clock_timestamp() - make_interval(secs => $1)
        and schema_name = 'public' and table_name = any($2::text[])
      order by id`,
    [seconds, tables],
  );
}

let lastPrune = 0;
/** Keeps the log small; at most once a minute per instance. */
async function prune(): Promise<void> {
  if (Date.now() - lastPrune < 60_000) return;
  lastPrune = Date.now();
  await db()
    .unsafe(
      "delete from selfhost.realtime_changes where changed_at < clock_timestamp() - interval '10 minutes'",
    )
    .catch(() => undefined);
}

export function realtimeStream(
  subscriptions: Subscription[],
  auth: RequestAuth,
  signal: AbortSignal,
  stillValid: () => Promise<boolean>,
): Response {
  const subs = subscriptions
    .filter(
      (s) =>
        s &&
        s.schema === "public" &&
        /^[A-Za-z_][A-Za-z0-9_]*$/.test(String(s.table)),
    )
    .slice(0, 20);
  const tables = [...new Set(subs.map((s) => s.table))];
  const { pollMs, streamSeconds, replaySeconds } = realtimeTiming();
  const encoder = new TextEncoder();
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let close: () => void = () => {};

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(
              `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
            ),
          );
        } catch {
          close();
        }
      };
      close = () => {
        if (closed) return;
        closed = true;
        if (timer) clearTimeout(timer);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      signal.addEventListener("abort", () => close(), { once: true });

      const deliver = async (sub: Subscription, change: Change) => {
        const base = {
          schema: change.schema,
          table: change.table,
          commit_timestamp: new Date().toISOString(),
          eventType: change.type,
          errors: null,
        };
        if (change.type === "DELETE") {
          send("change", {
            id: sub.id,
            payload: { ...base, new: {}, old: { id: change.row_id } },
          });
          return;
        }
        const filters = filterOf(sub);
        if (!filters || !change.row_id) return;
        const result = await executeSpec(
          {
            schema: "public",
            table: change.table,
            action: "select",
            columns: "*",
            returning: false,
            filters: [
              { kind: "op", column: "id", op: "eq", value: change.row_id },
              ...filters,
            ],
            order: [],
            limit: 1,
          },
          auth,
        );
        const row = Array.isArray(result.data) ? result.data[0] : null;
        if (!row) return;
        send("change", { id: sub.id, payload: { ...base, new: row, old: {} } });
      };

      const seen = new Set<string>();
      const ends = Date.now() + streamSeconds * 1000;
      let first = true;
      const poll = async () => {
        if (closed) return;
        try {
          if (!first && !(await stillValid())) return close();
          // The first poll replays the reconnect gap; later ones overlap the previous poll a
          // little so a transaction that committed late is not missed.
          const window = first
            ? replaySeconds
            : Math.ceil((pollMs * 3) / 1000) + 5;
          const changes = tables.length
            ? await recentChanges(tables, window)
            : [];
          if (first) {
            send("ready", { subscriptions: subs.map((s) => s.id) });
            first = false;
          }
          for (const change of changes) {
            if (seen.has(change.id)) continue;
            seen.add(change.id);
            for (const sub of subs) {
              if (sub.table !== change.table || sub.schema !== change.schema)
                continue;
              if (sub.event !== "*" && sub.event !== change.type) continue;
              await deliver(sub, change);
            }
          }
          if (!closed) controller.enqueue(encoder.encode(": ping\n\n"));
        } catch (error) {
          console.error(
            "[selfhost] realtime poll failed",
            (error as Error)?.message ?? error,
          );
          if (first) send("error", { message: "realtime unavailable" });
          return close();
        }
        if (Date.now() + pollMs >= ends) return close();
        timer = setTimeout(() => void poll(), pollMs);
      };
      void prune();
      await poll();
    },
    cancel() {
      close();
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}
