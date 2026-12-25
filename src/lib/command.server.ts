import { db } from "@/selfhost/server/db";
import { readMigrationStatus } from "./migration-status.server";
import { actorEmail, type GuardContext } from "./admin-guard.server";
import {
  type Ticket,
  type Metric,
  type Channel,
  type Change,
  reportPeriods,
  windowDays,
} from "./command.shared";
export async function loadCenter() {
  const sql = db(),
    start = windowDays(30).previous;
  const [tickets, channels, metrics, owners, mail, ai, reports, migrations] =
    await Promise.all([
      sql<
        Ticket[]
      >`select r.id,r.name,r.email,r.need body,coalesce(r.phone,'') phone,coalesce(r.company,'') company,r.created_at::text created,r.product_id product,r.request_type kind,r.status,
 coalesce(c.stage,case when r.status in ('resolved','rejected') then 'done' when coalesce(r.pending_question,'')<>'' then 'waiting' when r.status='in_progress' then 'doing' else 'new' end) stage,
 coalesce(c.priority,case r.urgency when 'urgent' then 3 when 'low' then 0 else 1 end) priority,
 c.owner_id as owner,c.due_at::text due,c.linked_id linked,c.archived_at is not null archived,coalesce(c.revision,0) revision,
 (select min(created_at)::text from public.request_replies where request_id=r.id and author_kind='team') as first,
 case when c.stage='done' then (select max(created_at)::text from public.command_history where request_id=r.id and action like 'stage:done%') when c.stage is null and r.status in ('resolved','rejected') then r.status_updated_at::text end as closed
 from public.suggestion_requests r left join public.command_cases c on c.request_id=r.id order by r.created_at desc limit 2001`,
      sql<
        Channel[]
      >`select * from (select id,visitor_name as name,visitor_email as email, last_message_at::text created,coalesce((select left(body,300) from public.live_chat_messages where chat_id=l.id order by created_at desc limit 1),'') body,status,'chat' as kind from public.live_chats l
 union all select id,name,email,created_at::text,left(message,300),status,'offer' from public.support_offers) u order by created desc limit 1001`,
      sql<
        Metric[]
      >`select day::text,dimension,label,hits::int from public.command_metrics where day>=${start}
 union all select day::text,'journey',event,sum(count)::int from public.journey_aggregates where day>=${start} group by day,event
 union all select day::text,'visit',case when visitor_key like 'p:%' then 'product' else 'site' end,count(*)::int from public.site_visits where day>=${start} group by 1,3
 union all select (created_at at time zone 'Asia/Riyadh')::date::text,'archi',case when requested_at is not null then 'human' else 'ai' end,count(*)::int from public.live_chats where created_at >= (${start}::date::timestamp at time zone 'Asia/Riyadh') group by 1,3
 union all select (created_at at time zone 'Asia/Riyadh')::date::text,'archi_topic',
 case when body ~* 'تكلفة|سعر|price|pricing' then 'Pricing · التسعير'
 when body ~* 'مشكلة|خطأ|دعم|error|support' then 'Support · الدعم'
 when body ~* 'تجربة|demo|trial' then 'Demo · التجربة'
 when body ~* 'خدمة|استشار|service|consult' then 'Services · الخدمات'
 else 'Other · أخرى' end,count(*)::int from public.live_chat_messages where sender='visitor' and created_at >= (${start}::date::timestamp at time zone 'Asia/Riyadh') group by 1,3`,
      sql<
        { id: string; email: string }[]
      >`select distinct u.id,u.email from auth.users u join public.user_roles r on u.id=r.user_id where r.role='admin'`,
      sql<
        { enabled: boolean; sent: string | null; failed: string | null }[]
      >`select enabled,(select max(created_at)::text from public.admin_activity where action='contact.email_sent') sent,(select max(created_at)::text from public.admin_activity where action in ('contact.email_failed','contact.email_skipped')) failed from public.smtp_settings`,
      sql<
        { ms: number | null; failures: number; total: number }[]
      >`select round(avg(duration_ms))::int ms,count(*) filter(where outcome='failure')::int failures,count(*)::int total from public.application_telemetry where operation='assistant' and created_at>now()-interval '24 hours'`,
      sql<
        { period: string; state: string }[]
      >`select period,state from public.command_reports order by created_at desc limit 4`,
      readMigrationStatus(),
    ]);
  return {
    tickets: [...tickets],
    channels: [...channels],
    metrics: [...metrics],
    owners: [...owners],
    mail: mail[0] ?? null,
    ai: ai[0] ?? null,
    reports: [...reports],
    migrations,
    backup: process.env["E20E_LAST_BACKUP_AT"] ?? null,
    scheduled: process.env["E20E_REPORTS"] === "on",
  };
}
export async function historyFor(id: string) {
  const rows = await db()<
    { at: string; actor: string; action: string; note: string }[]
  >`
 select * from (select h.created_at::text as at,coalesce(u.email,'') actor,h.action,h.note from public.command_history h left join auth.users u on u.id=h.actor_id where request_id=${id}
 union all select created_at::text,author_kind,'reply',body from public.request_replies where request_id=${id}
 union all select created_at::text,actor_email,action,'' from public.admin_activity where (target=${id} or target like ${"% " + id + " %"}) and action not like 'command.%'
 union all select created_at::text,sender,'chat',body from public.live_chat_messages where chat_id=${id}) t order by at desc limit 250`;
  return [...rows];
}
export async function updateCase(c: Change, ctx: GuardContext) {
  const sql = db();
  await sql.begin(async (tx) => {
    const [r] =
      await tx`select id from public.suggestion_requests where id=${c.id} for update`;
    if (!r) throw Error("missing");
    const [old] =
      await tx`select * from public.command_cases where request_id=${c.id} for update`;
    if ((old?.["revision"] ?? 0) !== c.revision) throw Error("conflict");
    if (
      c.owner &&
      !(
        await tx`select 1 from public.user_roles where user_id=${c.owner} and role='admin'`
      ).length
    )
      throw Error("owner");
    await tx`insert into public.command_cases(request_id,stage,priority,owner_id,due_at,linked_id,archived_at,revision)
 values (${c.id},${c.stage},${c.priority},${c.owner},${c.due},${c.linked},case when ${c.archived} then now() end,1)
 on conflict(request_id) do update set stage=excluded.stage,priority=excluded.priority,owner_id=excluded.owner_id,due_at=excluded.due_at,linked_id=excluded.linked_id,archived_at=excluded.archived_at,revision=command_cases.revision+1`;
    const action = c.archived
      ? "archive"
      : old?.["archived_at"]
        ? "restore"
        : old?.["stage"] !== c.stage
          ? "stage:" + c.stage
          : "edit";
    const summary = [
      action,
      "P" + c.priority,
      c.owner ?? "-",
      c.due ?? "-",
      c.linked ?? "-",
    ].join(" · ");
    await tx`insert into public.command_history(request_id,actor_id,action,note) values(${c.id},${ctx.userId},${summary},${c.note})`;
    await tx`insert into public.admin_activity(actor_id,actor_email,action,target) values(${ctx.userId},${actorEmail(ctx.claims)},${"command." + action},${c.id})`;
  });
}
export async function recordSignal(
  event: string,
  source: string,
  headers: Headers,
) {
  const sql = db(),
    now = new Date(),
    day = windowDays(1, +now).end;
  const values = [{ day, dimension: "signal", label: event }];
  if (event === "visit") {
    const ua = headers.get("user-agent") || "";
    const country =
      process.env["VERCEL"] === "1"
        ? headers.get("x-vercel-ip-country")
        : process.env["TRUST_COUNTRY_HEADER"] === "1"
          ? headers.get("x-country-code")
          : null;
    const extra = {
      country: country && /^[A-Z]{2}$/.test(country) ? country : "--",
      source,
      browser: /Edg/.test(ua)
        ? "Edge"
        : /Firefox|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome|CriOS/.test(ua)
            ? "Chrome"
            : /Safari/.test(ua)
              ? "Safari"
              : "Other",
      device: /iPad|Tablet/.test(ua)
        ? "Tablet"
        : /Mobile|Android/.test(ua)
          ? "Mobile"
          : "Desktop",
      language: headers.get("accept-language")?.startsWith("ar")
        ? "ar"
        : headers.get("accept-language")?.startsWith("en")
          ? "en"
          : "Other",
      hour: String((now.getUTCHours() + 3) % 24),
    };
    for (const [dimension, label] of Object.entries(extra))
      values.push({ day, dimension, label });
  }
  await sql`insert into public.command_metrics ${sql(values)} on conflict(day,dimension,label) do update set hits=command_metrics.hits+1`;
}
export async function sendReports() {
  const sql = db();
  await sql`delete from public.command_metrics where day<current_date-62`;
  if (process.env["E20E_REPORTS"] !== "on") return;
  for (const p of reportPeriods()) {
    const [row] =
      await sql`insert into public.command_reports(period,state) values(${p.period},'sending') on conflict do nothing returning period`;
    if (!row) continue;
    try {
      const [data] =
        await sql`select (select count(*) from public.site_visits where day between ${p.start} and ${p.end} and visitor_key not like 'p:%') visits,
 count(*) requests,count(*) filter(where r.status in ('resolved','rejected')) closed from public.suggestion_requests r left join public.command_cases c on r.id=c.request_id where c.archived_at is null and (r.created_at at time zone 'Asia/Riyadh')::date between ${p.start} and ${p.end}`;
      const { sendApplicationMail } = await import("./application-mail.server");
      await sendApplicationMail("notification", {
        to: "ea@e20e.tools",
        key: "command-" + p.period,
        subject: "E20E · ملخص الأداء / Performance · " + p.period,
        text: [
          p.start + " — " + p.end,
          "أيام الزيارة / Visitor days: " + data?.["visits"],
          "الطلبات / Requests: " + data?.["requests"],
          "المغلقة / Closed: " + data?.["closed"],
          "https://www.e20e.tools/admin",
        ].join("\n"),
      });
    } catch {
      await sql`update public.command_reports set state='failed' where period=${p.period}`;
      throw Error("report failed");
    }
    await sql`update public.command_reports set state='sent' where period=${p.period}`;
  }
}
