import { adminAr } from "@/lib/admin-workspace-copy";
import type { commandData } from "@/lib/command.functions";
import {
  type Ticket,
  matchesPeriod,
  windowDays,
  timing,
  classify,
  csvCell,
} from "@/lib/command.shared";
import { riyadhDay } from "@/lib/site-visits.shared";
import { names } from "@/lib/experience";
import type { Catalog } from "@/lib/catalog";
export type Center = Awaited<ReturnType<typeof commandData>>;
export type T = (ar: string, en: string) => string;
export const labels = (t: T) => ({
  stages: t(
    adminAr.New_Review_In_progress_Waiting_Done,
    "New|Review|In progress|Waiting|Done",
  ).split("|"),
  priority: t(adminAr.Low_Normal_High_Urgent, "Low|Normal|High|Urgent").split(
    "|",
  ),
  topics: t(
    adminAr.General_Support_Training_Demo_Pricing_Integration_Consulting,
    "General|Support|Training|Demo|Pricing|Integration|Consulting",
  ).split("|"),
});
export const day = (s: string) => riyadhDay(new Date(s));
export function analysis(d: Center, days: number, catalog: Catalog, t: T) {
  const w = windowDays(days),
    all = d.tickets.filter((r) => !r.archived);
  const within = (r: Ticket) => matchesPeriod(day(r.created), w);
  const current = all.filter(within),
    previous = all.filter((r) => matchesPeriod(day(r.created), w, true));
  const open = all.filter((r) => timing(r).open);
  const tasks = open
    .filter(
      (r) =>
        timing(r).late ||
        r.stage === "new" ||
        r.priority === 3 ||
        (r.due && day(r.due) <= w.end),
    )
    .sort(
      (a, b) =>
        Number(timing(b).late) - Number(timing(a).late) ||
        b.priority - a.priority ||
        a.created.localeCompare(b.created),
    );
  const metrics = d.metrics.filter((m) => matchesPeriod(m.day, w));
  function count(key: string, prior = false, dimension = "journey") {
    return d.metrics.reduce(
      (n, m) =>
        n +
        (m.dimension === dimension &&
        m.label === key &&
        matchesPeriod(m.day, w, prior)
          ? m.hits
          : 0),
      0,
    );
  }
  function group(dim: string) {
    const map = new Map<string, number>();
    metrics
      .filter((m) => m.dimension === dim)
      .forEach((m) => map.set(m.label, (map.get(m.label) ?? 0) + m.hits));
    return [...map].sort((a, b) => b[1] - a[1]);
  }
  const products = names
    .map((name) => {
      const id = catalog.products.find(
        (x) => x.name.toLowerCase() === name.toLowerCase(),
      )?.id;
      const views = count("home_view_" + name);
      return {
        name,
        id,
        views,
        delta: views - count("home_view_" + name, true),
        compare: count("home_compare_" + name),
        launch: count("home_launch_" + name),
        requests: current.filter((x) => x.product === id).length,
      };
    })
    .sort((a, b) => b.views - a.views);
  const topics = labels(t)
    .topics.map((name, i) => ({
      name,
      total: current.filter((r) => classify(r.body) === i).length,
    }))
    .sort((a, b) => b.total - a.total);
  const visits = count("site", false, "visit"),
    before = count("site", true, "visit");
  const funnel: [string, number][] = [
    [t(adminAr.Visitor_days, "Visitor days"), visits],
    [
      t(adminAr.Robot_views, "Robot views"),
      products.reduce((n, p) => n + p.views, 0),
    ],
    [
      t(adminAr.Product_visitor_days, "Product visitor days"),
      count("product", false, "visit"),
    ],
    [
      t(adminAr.App_opens, "App opens"),
      products.reduce((n, p) => n + p.launch, 0),
    ],
    [
      t(adminAr.Contact_starts, "Contact starts"),
      count("contact_started") + count("service_started"),
    ],
    [t(adminAr.Requests, "Requests"), current.length],
  ];
  const mean = (key: "first" | "resolution") => {
    const a = current.map((r) => timing(r)[key]).filter((x) => x != null);
    return a.length
      ? (a.reduce((s, n) => s + n, 0) / a.length).toFixed(1)
      : "—";
  };
  const late = open.filter((r) => timing(r).late),
    waiting = d.channels.filter((r) => r.status === "waiting");
  const alerts = [
    late.length &&
      t(adminAr.Response_overdue, "Response overdue") + " · " + late.length,
    waiting.length &&
      t(adminAr.Waiting_chats2, "Waiting chats") + " · " + waiting.length,
    (!d.mail?.enabled ||
      (d.mail.failed && (!d.mail.sent || d.mail.failed > d.mail.sent))) &&
      t(adminAr.Check_mail_delivery, "Check mail delivery"),
    before > 0 &&
      visits < before * 0.8 &&
      t(adminAr.Visits_down_over_20, "Visits down over 20%"),
    !!d.ai?.failures &&
      t(adminAr.Assistant_failures_24h, "Assistant failures · 24h") +
        " · " +
        d.ai?.failures,
    d.migrations?.pending.length &&
      t(adminAr.Database_migration_pending, "Database migration pending"),
    d.reports.some((r) => r.state === "failed") &&
      t(adminAr.Scheduled_report_failed, "Scheduled report failed"),
  ].filter(Boolean);
  const human = count("human", false, "archi"),
    chats = human + count("ai", false, "archi");
  const signals: [string, number][] = [
    [t(adminAr.Drag_starts, "Drag starts"), count("home_drag")],
    [t(adminAr.Completed_drags, "Completed drags"), count("home_transformed")],
    [t(adminAr.Tours, "Tours"), count("home_tour")],
    [t(adminAr.Completed_tours, "Completed tours"), count("home_finished")],
    [
      t(adminAr.Film_starts, "Film starts"),
      count("film_start", false, "signal"),
    ],
    [t(adminAr.Film_ends, "Film ends"), count("film_end", false, "signal")],
    [
      "Express · " + t(adminAr.Start, "Start"),
      count("express_start", false, "signal"),
    ],
    [
      "Express · " + t(adminAr.Finish, "Finish"),
      count("express_complete", false, "signal"),
    ],
    [
      "Express · " + t(adminAr.Manual_opens, "Manual opens"),
      count("express_open", false, "signal"),
    ],
    [t(adminAr.Archi_chats, "Archi chats"), chats],
    [t(adminAr.Human_requests, "Human requests"), human],
  ];
  const rows = [
    [t(adminAr.Period, "Period"), w.start, w.end],
    [
      t(adminAr.Product, "Product"),
      t(adminAr.Views, "Views"),
      t(adminAr.Change, "Change"),
      t(adminAr.Compare, "Compare"),
      t(adminAr.Launch, "Launch"),
      t(adminAr.Requests2, "Requests"),
    ],
    ...products.map((p) =>
      [p.name, p.views, p.delta, p.compare, p.launch, p.requests].map(String),
    ),
    ...funnel.concat(signals).map((row) => row.map(String)),
    ...["country", "device", "browser", "language", "source"].flatMap((dim) =>
      group(dim).map(([k, v]) => [dim, k, String(v)]),
    ),
  ];
  return {
    w,
    open,
    all,
    current,
    previous,
    tasks,
    metrics,
    count,
    group,
    products,
    topics,
    visits,
    before,
    funnel,
    mean,
    late,
    waiting,
    alerts,
    chats,
    human,
    signals,
    rows,
  };
}
export type Stats = ReturnType<typeof analysis>;
export async function reportBlob(rows: string[][], xlsx: boolean, ar: boolean) {
  let blob: Blob;
  if (xlsx) {
    const {
      default: { Workbook },
    } = await import("exceljs");
    const book = new Workbook(),
      sheet = book.addWorksheet("E20E", {
        views: [{ rightToLeft: ar, state: "frozen", ySplit: 2 }],
      });
    sheet.addRows(rows);
    sheet.columns.forEach((col, i) => {
      col.width = i ? 18 : 32;
    });
    sheet.getRow(2).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(2).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF08483F" },
    };
    blob = new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  } else
    blob = new Blob(
      ["\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    );
  return blob;
}
export async function download(rows: string[][], xlsx: boolean, ar: boolean) {
  const blob = await reportBlob(rows, xlsx, ar);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "E20E-" + riyadhDay() + (xlsx ? ".xlsx" : ".csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
