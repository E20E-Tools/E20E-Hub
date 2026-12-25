import { z } from "zod";
import { riyadhDay } from "./site-visits.shared";
export function commandIntent(query: string) {
  if (/انخف|تراجع|trend|decline|drop/i.test(query)) return 4;
  if (/48|٤٨|تأخر|overdue|رد/i.test(query)) return 2;
  if (/مشكل|موضوع|مواضيع|topic|problem/i.test(query)) return 3;
  return /منتج|product|اهتمام/i.test(query) ? 1 : 0;
}
export const stages = ["new", "review", "doing", "waiting", "done"] as const;
export const changeSchema = z
  .object({
    id: z.string().uuid(),
    revision: z.number().int().nonnegative(),
    stage: z.enum(stages),
    priority: z.number().int().min(0).max(3),
    owner: z.string().uuid().nullable(),
    due: z.string().datetime().nullable(),
    linked: z.string().uuid().nullable(),
    archived: z.boolean(),
    note: z.string().trim().max(2000),
  })
  .strict()
  .refine((v) => v.id !== v.linked);
export type Change = z.infer<typeof changeSchema>;
export type Ticket = Omit<Change, "note"> & {
  name: string;
  email: string;
  body: string;
  created: string;
  product: string | null;
  kind: string;
  status: string;
  first: string | null;
  closed: string | null;
  company: string;
  phone: string;
};
export type Channel = {
  id: string;
  name: string;
  email: string;
  created: string;
  body: string;
  status: string;
  kind: "chat" | "offer";
};
export type Metric = {
  day: string;
  dimension: string;
  label: string;
  hits: number;
};
export const signals = [
  "film_start",
  "film_end",
  "express_start",
  "express_complete",
  "express_open",
  "visit",
] as const;
export const hour = 3600000;
export function windowDays(days: number, at = Date.now()) {
  const date = (offset: number) => riyadhDay(new Date(at - offset * 24 * hour));
  return { start: date(days - 1), end: date(0), previous: date(2 * days - 1) };
}
export function matchesPeriod(
  day: string,
  w: ReturnType<typeof windowDays>,
  prior = false,
) {
  return prior
    ? day >= w.previous && day < w.start
    : day >= w.start && day <= w.end;
}
export function classify(text: string) {
  const tests = [
    /خطأ|عطل|مشكلة|لا يعمل|bug|issue|error|broken|support/i,
    /تدريب|تأهيل|train|workshop/i,
    /عرض|تجرب|demo|trial/i,
    /سعر|تكلف|شراء|price|cost|pricing|quote/i,
    /تكامل|ربط|integration|\bapi\b/i,
    /استشار|تنفيذ|consult|implementation/i,
  ];
  return tests.findIndex((re) => re.test(text)) + 1;
}
export function brief(text: string) {
  const parts = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?؟。])\s+/u)
    .filter(Boolean);
  const key = parts.slice(1).find((s) => classify(s) || /[?؟]/.test(s));
  return [parts[0], key ?? parts.at(-1)]
    .filter((x, i, a) => x && a.indexOf(x) === i)
    .join(" ")
    .slice(0, 320);
}
export function timing(t: Ticket, now = Date.now()) {
  const elapsed = (date: string | null) =>
    Math.max(
      0,
      ((date ? Date.parse(date) : now) - Date.parse(t.created)) / hour,
    );
  const open = !t.archived && t.stage !== "done";
  return {
    open,
    late: open && !t.first && elapsed(null) >= [48, 24, 8, 2][t.priority]!,
    due: open && !!t.due && Date.parse(t.due) <= now,
    first: t.first ? elapsed(t.first) : null,
    resolution: t.closed ? elapsed(t.closed) : null,
  };
}
export function duplicates(items: Ticket[], ticket: Ticket) {
  return items.filter(
    (x) =>
      x.id !== ticket.id &&
      x.email &&
      x.email.trim().toLowerCase() === ticket.email.trim().toLowerCase() &&
      x.kind === ticket.kind &&
      x.product === ticket.product,
  );
}
export function reportPeriods(at = new Date()) {
  const date = riyadhDay(at),
    d = new Date(date + "T00:00:00Z"),
    out: { period: string; start: string; end: string }[] = [];
  const before = (n: number) =>
    new Date(+d - 86400000 * n).toISOString().slice(0, 10);
  if (d.getUTCDay() === 0)
    out.push({ period: "week-" + date, start: before(7), end: before(1) });
  if (d.getUTCDate() === 1)
    out.push({
      period: "month-" + date,
      start: before(1).slice(0, 7) + "-01",
      end: before(1),
    });
  return out;
}
export function csvCell(s: string) {
  return (
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
  );
}
