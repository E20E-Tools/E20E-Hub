import { expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import {
  changeSchema,
  reportPeriods,
  classify,
  timing,
  csvCell,
  windowDays,
  duplicates,
  type Ticket,
} from "@/lib/command.shared";
import {
  loadCenter,
  updateCase,
  historyFor,
  sendReports,
} from "@/lib/command.server";
const fixture = vi.hoisted(() => ({ sql: null as unknown, send: vi.fn() }));
vi.mock("@/selfhost/server/db", () => ({ db: () => fixture.sql }));
vi.mock("@/lib/application-mail.server", () => ({
  sendApplicationMail: fixture.send,
}));
it("uses Riyadh boundaries for comparisons, weekly and monthly reports", () => {
  expect(windowDays(1, Date.parse("2026-12-18T21:01Z"))).toEqual({
    start: "2026-12-19",
    end: "2026-12-19",
    previous: "2026-12-18",
  });
  expect(reportPeriods(new Date("2026-02-28T22:00Z"))).toEqual([
    { period: "week-2026-03-01", start: "2026-02-22", end: "2026-02-28" },
    { period: "month-2026-03-01", start: "2026-02-01", end: "2026-02-28" },
  ]);
});
it("protects exports, detects topics and ignores archived or answered cases in SLA", () => {
  expect(csvCell(" =2+2")).toBe('"\' =2+2"');
  expect(classify("طلب تدريب")).toBe(2);
  expect(classify("integration")).toBe(5);
  const r = {
    created: "2026-01-01T00:00Z",
    priority: 3,
    email: "EXAMPLE@example.test",
    id: "one",
    kind: "support",
  } as Ticket;
  expect(timing(r, Date.parse("2026-01-01T02:00Z")).late).toBe(true);
  expect(timing({ ...r, archived: true }).late).toBe(false);
  expect(timing({ ...r, first: r.created }).late).toBe(false);
  expect(
    duplicates([r, { ...r, id: "two", email: r.email.toLowerCase() }], r),
  ).toHaveLength(1);
});
it("applies additive migration on isolated PostgreSQL and preserves requests through workflow, archive, restore and stale writes", async () => {
  const pg = await PGlite.create();
  function tag(client: Pick<PGlite, "query">) {
    return async (strings: TemplateStringsArray, ...args: unknown[]) =>
      (
        await client.query(
          strings.reduce((s, v, i) => s + (i ? "$" + i : "") + v, ""),
          args,
        )
      ).rows;
  }
  fixture.sql = Object.assign(tag(pg), {
    begin: <T>(f: (q: ReturnType<typeof tag>) => Promise<T>) =>
      pg.transaction((tx) => f(tag(tx))),
  });
  const id = crypto.randomUUID(),
    userId = crypto.randomUUID();
  try {
    await pg.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
 create table auth.users(id uuid,email text);create table user_roles(user_id uuid, role text);
 create table suggestion_requests(id uuid primary key,name text,email text,need text,phone text,company text,created_at timestamptz,product_id text,request_type text,status text,pending_question text,urgency text,status_updated_at timestamptz);
 create table request_replies(request_id uuid,created_at timestamptz,author_kind text,body text);
 create table live_chats(id uuid,visitor_name text,visitor_email text,last_message_at timestamptz,status text,requested_at timestamptz,created_at timestamptz);
 create table live_chat_messages(chat_id uuid,sender text,body text,created_at timestamptz);
 create table support_offers(id uuid,name text,email text,created_at timestamptz,message text,status text);
 create table journey_aggregates(day date,event text,count integer);create table site_visits(day date,visitor_key text);
 create table admin_activity(actor_id uuid,actor_email text,action text,target text,created_at timestamptz default now());
 create table smtp_settings(enabled boolean);create table application_telemetry(duration_ms int,outcome text,operation text,created_at timestamptz);
 insert into suggestion_requests(id,name,email,need,created_at,request_type,status) values('${id}','Test','test@example.test','تدريب',now(),'general','new');
 insert into user_roles values('${userId}','admin');`);
    const original = await pg.query("select * from suggestion_requests");
    await pg.exec(
      await readFile("drizzle/migrations/0099_command_center.sql", "utf8"),
    );
    expect((await loadCenter()).tickets[0]?.stage).toBe("new");
    const ctx = {
      userId,
      claims: { email: "admin@example.test" },
      supabase: { rpc: async () => ({ data: true, error: null }) },
    };
    const change = changeSchema.parse({
      id,
      owner: userId,
      stage: "review",
      archived: false,
      due: null,
      linked: null,
      revision: 0,
      priority: 2,
      note: "internal",
    });
    await updateCase(change, ctx);
    await expect(updateCase(change, ctx)).rejects.toThrow("conflict");
    await expect(
      updateCase({ ...change, revision: 1, owner: crypto.randomUUID() }, ctx),
    ).rejects.toThrow("owner");
    await updateCase({ ...change, revision: 1, archived: true }, ctx);
    expect((await loadCenter()).tickets[0]?.archived).toBe(true);
    await updateCase({ ...change, revision: 2, archived: false }, ctx);
    expect((await loadCenter()).tickets[0]?.archived).toBe(false);
    expect(await historyFor(id)).toHaveLength(3);
    expect((await pg.query("select * from suggestion_requests")).rows).toEqual(
      original.rows,
    );
    await pg.exec("set role authenticated");
    await expect(pg.query("select * from command_history")).rejects.toThrow();
    await pg.exec("reset role");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-01T08:00Z"));
    vi.stubEnv("E20E_REPORTS", "on");
    await sendReports();
    await sendReports();
    expect(fixture.send).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await pg.close();
  }
}, 90000);
