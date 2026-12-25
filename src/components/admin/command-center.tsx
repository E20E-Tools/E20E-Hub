import { adminAr } from "@/lib/admin-workspace-copy";
import { useState, useEffect, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  ChartNoAxesCombined,
  Columns3,
  Inbox,
  LayoutDashboard,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { commandData, commandProbe } from "@/lib/command.functions";
import type { Catalog } from "@/lib/catalog";
import {
  commandIntent,
  timing,
  type Ticket,
  type Channel,
  hour,
} from "@/lib/command.shared";
import { useAdminCopy } from "./ui";
import type { Go } from "./shell";
import { analysis, type Center, type Stats, type T } from "./command-model";
import { Board, Line, Detail } from "./command-inbox";
import { Products, Report, Bars } from "./command-report";
import "./command.css";
type Props = { catalog: Catalog; go: Go; classic: () => void };
const panels = [
  "home",
  "inbox",
  "board",
  "people",
  "reports",
  "archi",
  "health",
  "trash",
] as const;
type Panel = (typeof panels)[number];
const icons = [
  LayoutDashboard,
  Inbox,
  Columns3,
  Users,
  ChartNoAxesCombined,
  Sparkles,
  Activity,
  Trash2,
];
export default function CommandCenter(props: Props) {
  const { language } = useAdminCopy();
  const t: T = (ar, en) => (language === "ar" ? ar : en);
  const q = useQuery({
    queryKey: ["admin", "command"],
    queryFn: () => commandData(),
    refetchInterval: 60000,
    retry: 1,
  });
  return (
    <div className="cc" dir={t("rtl", "ltr")}>
      <div className="cc-tools cc-top">
        <div>
          <small>E20E · COMMAND CENTER 4.0</small>
          <h1>{t(adminAr.Command_center, "Command center")}</h1>
        </div>
        <button
          onClick={() => q.refetch()}
          disabled={q.isFetching}
          aria-label={t(adminAr.Refresh, "Refresh")}
        >
          <RefreshCw size={16} />
          {q.dataUpdatedAt
            ? new Date(q.dataUpdatedAt).toLocaleTimeString(language, {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "…"}
        </button>
        <button onClick={props.classic}>
          {t(adminAr.Classic_dashboard, "Classic dashboard")}
        </button>
      </div>
      {q.isError && (
        <p role="alert">
          {t(
            adminAr.Refresh_failed_Check_connectivity_and_migration_0099,
            "Refresh failed. Check connectivity and migration 0099.",
          )}
        </p>
      )}
      {q.data ? (
        <Workspace {...props} d={q.data} t={t} />
      ) : q.isPending ? (
        <section aria-busy="true">
          {t(adminAr.Loading_overview, "Loading overview…")}
        </section>
      ) : null}
    </div>
  );
}
const cards = ["visits", "requests", "open", "late"];
type Filter =
  | "all"
  | "open"
  | "late"
  | "tasks"
  | "period"
  | "waiting"
  | "unassigned"
  | "urgent";
export function Workspace({
  d,
  t,
  catalog,
  go,
}: {
  d: Center;
  t: T;
  catalog: Catalog;
  go: Go;
}) {
  const [panel, view] = useState<Panel>("home"),
    [days, range] = useState(7),
    [q, search] = useState(""),
    [filter, choose] = useState<Filter>("all"),
    [selected, open] = useState<Ticket | Channel | null>(null),
    [product, focus] = useState(""),
    [order, sort] = useState(cards),
    [hidden, hide] = useState<string[]>([]),
    [custom, edit] = useState(false),
    [owner, assign] = useState("");
  const a = analysis(d, days, catalog, t);
  const nav = t(
    adminAr.Overview_Inbox_Board_Customers_Reports_Archi_Health,
    "Overview|Inbox|Board|Customers|Reports|Archi|Health|Trash",
  ).split("|");
  useEffect(() => {
    try {
      const pref = JSON.parse(localStorage.getItem("cc-layout") || "{}");
      if (
        Array.isArray(pref.order) &&
        [...new Set(pref.order)].sort().join() === [...cards].sort().join() &&
        pref.order.length === 4
      )
        sort(pref.order);
      if (Array.isArray(pref.hidden))
        hide(pref.hidden.filter((v: string) => cards.includes(v)));
    } catch {}
  }, []);
  function layout(list: string[], off: string[]) {
    sort(list);
    hide(off);
    try {
      localStorage.setItem(
        "cc-layout",
        JSON.stringify({ order: list, hidden: off }),
      );
    } catch {}
  }
  function navigate(p: Panel, f: Filter = "all", id = "") {
    view(p);
    choose(f);
    focus(id);
    search("");
    assign("");
    edit(false);
  }
  const stats: [string, number, string, () => void][] = [
    [
      t(adminAr.Visitor_days, "Visitor days"),
      a.visits,
      delta(a.visits, a.before),
      () => navigate("reports"),
    ],
    [
      t(adminAr.Period_requests, "Period requests"),
      a.current.length,
      delta(a.current.length, a.previous.length),
      () => navigate("inbox", "period"),
    ],
    [
      t(adminAr.Open_requests, "Open requests"),
      a.open.length,
      t(adminAr.All_periods, "All periods"),
      () => navigate("inbox", "open"),
    ],
    [
      t(adminAr.Response_overdue, "Response overdue"),
      a.late.length,
      t(adminAr.By_priority, "By priority"),
      () => navigate("inbox", "late"),
    ],
  ];
  const entries = d.tickets.filter((r) => {
    if (
      r.archived !== (panel === "trash") ||
      (product && r.product !== product) ||
      (owner && r.owner !== owner)
    )
      return false;
    switch (filter) {
      case "period":
        return a.current.includes(r);
      case "open":
        return timing(r).open;
      case "late":
        return timing(r).late;
      case "tasks":
        return a.tasks.includes(r);
      case "waiting":
        return false;
      case "unassigned":
        return !r.owner;
      case "urgent":
        return r.priority === 3;
      default:
        return true;
    }
  });
  const matches = (r: Ticket | Channel) =>
    [
      r.name,
      r.email,
      r.id,
      r.body,
      r.kind,
      ...("stage" in r ? [r.phone, r.company, r.product, r.stage] : []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  const merged = [
    ...entries,
    ...(panel === "trash" || owner || product
      ? []
      : d.channels.filter(
          (c) =>
            filter === "all" ||
            (filter === "waiting" && c.status === "waiting"),
        )),
  ]
    .sort((a, b) => Date.parse(b.created) - Date.parse(a.created))
    .filter(matches);
  const customers = new Map<string, (Ticket | Channel)[]>();
  for (const r of merged) {
    const key = r.email?.toLowerCase() || r.id;
    customers.set(key, [...(customers.get(key) ?? []), r]);
  }
  const empty = (
    <p className="cc-empty">
      {t(adminAr.No_matching_items, "No matching items")}
    </p>
  );
  function lines(items: (Ticket | Channel)[]) {
    return items.length
      ? items.map((x) => <Line key={x.id} r={x} t={t} open={() => open(x)} />)
      : empty;
  }
  const byProduct = (id: string) => navigate("inbox", "period", id);
  return (
    <>
      <nav aria-label={t(adminAr.Admin_tools, "Admin tools")}>
        {panels.map((p, i) => {
          const Icon = icons[i]!;
          return (
            <button
              key={p}
              aria-pressed={panel === p}
              onClick={() => navigate(p)}
            >
              <Icon size={16} />
              {nav[i]}
              {p === "health" && !!a.alerts.length && <b>{a.alerts.length}</b>}
            </button>
          );
        })}
      </nav>
      {(d.tickets.length > 2000 || d.channels.length > 1000) && (
        <p role="alert">
          {t(
            adminAr.Limited_to_latest_2_001_requests_and,
            "Limited to latest 2,001 requests and 1,001 chats and offers. Use classic search for older records.",
          )}
        </p>
      )}
      {["home", "reports", "archi"].includes(panel) && (
        <div className="cc-tools cc-period">
          <b>
            {t(adminAr.Riyadh, "Riyadh")} ·{" "}
            <bdi>
              {a.w.start} — {a.w.end}
            </bdi>
          </b>
          {[1, 7, 30].map((n) => (
            <button key={n} aria-pressed={n === days} onClick={() => range(n)}>
              {n === 1
                ? t(adminAr.Today, "Today")
                : n + t(adminAr.days, " days")}
            </button>
          ))}
          {panel === "home" && (
            <button onClick={() => edit(!custom)}>
              {t(adminAr.Customize, "Customize")}
            </button>
          )}
        </div>
      )}
      {panel === "home" && (
        <>
          {custom && (
            <section>
              {order.map((id, i) => (
                <div className="cc-tools" key={id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!hidden.includes(id)}
                      onChange={() =>
                        layout(
                          order,
                          hidden.includes(id)
                            ? hidden.filter((x) => x !== id)
                            : [...hidden, id],
                        )
                      }
                    />{" "}
                    {stats[cards.indexOf(id)]![0]}
                  </label>
                  <button
                    disabled={!i}
                    onClick={() => {
                      const a = [...order];
                      a.splice(i, 1);
                      a.splice(i - 1, 0, id);
                      layout(a, hidden);
                    }}
                  >
                    ↑ {t(adminAr.Move_up, "Move up")}
                  </button>
                </div>
              ))}
              <button onClick={() => layout(cards, [])}>
                {t(adminAr.Reset, "Reset")}
              </button>
            </section>
          )}
          <div className="cc-stats">
            {order
              .filter((x) => !hidden.includes(x))
              .map((id) => {
                const [label, note, detail, action] = stats[cards.indexOf(id)]!;
                return (
                  <button key={id} onClick={action}>
                    <span>
                      {label}
                      <ArrowUpRight size={16} />
                    </span>
                    <strong>{note}</strong>
                    <small dir="auto">{detail}</small>
                  </button>
                );
              })}
          </div>
          <div className="cc-grid cc-overview">
            <section>
              <header>
                <h2>
                  {t(adminAr.Today_s_queue, "Today’s queue")} · {a.tasks.length}
                </h2>
                <button onClick={() => navigate("inbox", "tasks")}>
                  {t(adminAr.View_all, "View all")}
                </button>
              </header>
              {lines(a.tasks.slice(0, 5))}
            </section>
            <div className="cc-stack">
              <section className="cc-summary">
                <header>
                  <h3>
                    <Sparkles size={17} />{" "}
                    {t(adminAr.Archi_briefing, "Archi briefing")}
                  </h3>
                  <button onClick={() => navigate("archi")}>↗</button>
                </header>
                <p>
                  {t(adminAr.Requests_received, "Requests received")} ·{" "}
                  {a.current.length} (
                  {delta(a.current.length, a.previous.length)}).{" "}
                  {t(adminAr.Due_now, "Due now")} ·{" "}
                  {a.open.filter((x) => timing(x).due).length}.
                </p>
                <small>
                  {t(
                    adminAr.Mean_hours_to_reply_close,
                    "Mean hours to reply / close",
                  )}{" "}
                  · {a.mean("first")} / {a.mean("resolution")}
                </small>
              </section>
              <section>
                <header>
                  <h3>{t(adminAr.Alerts, "Alerts")}</h3>
                  <button onClick={() => navigate("health")}>
                    {t(adminAr.View, "View")}
                  </button>
                </header>
                {a.alerts.length
                  ? a.alerts.slice(0, 3).map((v, i) => (
                      <button
                        className="cc-alert"
                        key={i}
                        onClick={() =>
                          navigate(
                            v === a.alerts[0] && a.late.length
                              ? "inbox"
                              : "health",
                            "late",
                          )
                        }
                      >
                        {v}
                      </button>
                    ))
                  : empty}
              </section>
            </div>
          </div>
          <section>
            <header>
              <h2>{t(adminAr.Product_performance, "Product performance")}</h2>
              <button onClick={() => navigate("reports")}>
                {t(adminAr.Analyze_export, "Analyze & export")}
              </button>
            </header>
            <Products a={a} t={t} filter={byProduct} />
          </section>
        </>
      )}
      {["inbox", "people", "trash", "board"].includes(panel) && (
        <section>
          <header>
            <h2>{nav[panels.indexOf(panel)]}</h2>
            <button onClick={() => go("customers", "requests")}>
              {t(adminAr.Original_requests, "Original requests")}
            </button>
          </header>
          <div className="cc-tools">
            <input
              aria-label={t(adminAr.Search, "Search")}
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder={t(
                adminAr.Name_email_ID_or_text,
                "Name, email, ID or text…",
              )}
            />
            {panel !== "trash" && (
              <>
                <select
                  aria-label={t(adminAr.Filter, "Filter")}
                  value={filter}
                  onChange={(e) => choose(e.target.value as Filter)}
                >
                  {[
                    "all",
                    "open",
                    "late",
                    "tasks",
                    "period",
                    "waiting",
                    "unassigned",
                    "urgent",
                  ]
                    .filter((k) => panel !== "board" || k !== "waiting")
                    .map((k, i) => (
                      <option key={k} value={k}>
                        {
                          (
                            {
                              all: t(adminAr.View_all, "All"),
                              open: t(adminAr.Open, "Open"),
                              late: t(adminAr.Overdue, "Overdue"),
                              tasks: t(adminAr.Today, "Today"),
                              period: t(
                                adminAr.Period_requests2,
                                "Period requests",
                              ),
                              waiting: t(
                                adminAr.Waiting_chats,
                                "Waiting chats",
                              ),
                              unassigned: t(adminAr.Unassigned, "Unassigned"),
                              urgent: t(adminAr.Urgent, "Urgent"),
                            } as Record<string, string>
                          )[k]
                        }
                      </option>
                    ))}
                </select>
                <select
                  aria-label={t(adminAr.Product, "Product")}
                  value={product}
                  onChange={(e) => focus(e.target.value)}
                >
                  <option value="">
                    {t(adminAr.All_products, "All products")}
                  </option>
                  {catalog.products.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t(adminAr.Owner, "Owner")}
                  value={owner}
                  onChange={(e) => assign(e.target.value)}
                >
                  <option value="">{t(adminAr.All_staff, "All staff")}</option>
                  {d.owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.email}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          {panel === "trash" && (
            <p>
              {t(
                adminAr.Restorable_archive_Original_records_and_customer_access,
                "Restorable archive. Original records and customer access are preserved.",
              )}
            </p>
          )}
          {panel === "board" ? (
            <>
              <small>
                {t(
                  adminAr.Drag_or_open_to_move_Internal_stages,
                  "Drag or open to move. Internal stages do not notify customers.",
                )}
              </small>
              <Board items={entries.filter(matches)} t={t} open={open} />
            </>
          ) : panel === "people" ? (
            customers.size ? (
              [...customers].map(([key, group]) => (
                <details key={key}>
                  <summary>
                    {group[0]!.name} · {key} · {group.length}
                  </summary>
                  {lines(group)}
                </details>
              ))
            ) : (
              empty
            )
          ) : (
            lines(merged)
          )}
        </section>
      )}
      {panel === "reports" && <Report a={a} t={t} filter={byProduct} />}
      {panel === "archi" && <Archi a={a} t={t} lines={lines} />}
      {panel === "health" && <Health d={d} a={a} t={t} go={go} />}
      {selected && (
        <Detail
          key={selected.id}
          d={d}
          item={selected}
          t={t}
          go={go}
          open={open}
          close={() => open(null)}
        />
      )}
    </>
  );
}
function delta(n: number, b: number) {
  return (n > b ? "+" : "") + (n - b) + " / " + b;
}
function Archi({
  a,
  t,
  lines,
}: {
  a: Stats;
  t: T;
  lines: (x: Ticket[]) => ReactNode;
}) {
  const [query, set] = useState("");
  const key = commandIntent(query);
  return (
    <section>
      <h2>Archi Admin</h2>
      <small>
        {t(
          adminAr.Local_rules_No_external_data_sharing_or,
          "Local rules. No external data sharing or automatic replies.",
        )}
      </small>
      <div className="cc-tools">
        {t(
          adminAr.Daily_summary_Top_products_48_hours_unanswered,
          "Daily summary|Top products|48 hours unanswered|Common topics|Downward trends",
        )
          .split("|")
          .map((s) => (
            <button key={s} onClick={() => set(s)}>
              {s}
            </button>
          ))}
      </div>
      <input
        type="search"
        aria-label="Archi"
        value={query}
        placeholder={t(
          adminAr.Ask_about_products_or_follow_up,
          "Ask about products or follow-up…",
        )}
        onChange={(e) => set(e.target.value)}
      />
      <h3>
        {t(adminAr.Period_requests, "Period requests")} · {a.current.length} ·{" "}
        {t(adminAr.Overdue_now, "Overdue now")} · {a.late.length}
      </h3>
      {key === 1 ? (
        <Bars t={t} rows={a.products.map((x) => [x.name, x.views])} />
      ) : key === 2 ? (
        lines(
          a.open.filter(
            (x) => !x.first && Date.now() - Date.parse(x.created) >= 48 * hour,
          ),
        )
      ) : key === 3 ? (
        <Bars t={t} rows={a.topics.map((x) => [x.name, x.total])} />
      ) : key === 4 ? (
        <>
          <small>
            {t(
              adminAr.Changes_in_views_alone_cannot_establish_cause,
              "Changes in views alone cannot establish cause.",
            )}
          </small>
          {a.products.map((p) => (
            <p key={p.name}>
              {p.name} · {p.delta}
            </p>
          ))}
        </>
      ) : (
        lines(a.tasks)
      )}
    </section>
  );
}
function Health({ a, d, t, go }: { a: Stats; d: Center; t: T; go: Go }) {
  const run = useMutation({ mutationFn: () => commandProbe() });
  const fmt = (v: string | null | undefined) =>
    v ? new Date(v).toLocaleString(t("ar", "en")) : "—";
  return (
    <div className="cc-grid">
      <section>
        <h2>{t(adminAr.System_health, "System health")}</h2>
        {a.alerts.map((s, i) => (
          <p key={i} className="cc-warn">
            {s}
          </p>
        ))}
        <p>
          PostgreSQL · {t(adminAr.Connected, "Connected")} ·{" "}
          {d.migrations
            ? d.migrations.pending.join(", ") || d.migrations.latestApplied
            : "—"}
        </p>
        <p>
          SMTP ·{" "}
          {d.mail?.enabled
            ? t(adminAr.Enabled, "Enabled")
            : t(adminAr.Off, "Off")}
        </p>
        <small>
          {t(adminAr.Last_accepted_failed, "Last accepted / failed")} ·{" "}
          {fmt(d.mail?.sent)} / {fmt(d.mail?.failed)}
        </small>
        <p>
          Archi · 24h · {d.ai?.total ?? 0} · {d.ai?.ms ?? "—"} ms
        </p>
        <p>
          {t(adminAr.Waiting_active, "Waiting / active")} · {a.waiting.length} /{" "}
          {
            d.channels.filter((x) => x.kind === "chat" && x.status === "active")
              .length
          }
        </p>
        <p>
          {t(adminAr.Last_reported_backup, "Last reported backup")} ·{" "}
          {fmt(d.backup)}
        </p>
        <p>
          {t(adminAr.Weekly_monthly_reports, "Weekly & monthly reports")} ·{" "}
          {d.scheduled ? "ea@e20e.tools" : t(adminAr.Off2, "Off")}
        </p>
        {d.reports.map((x) => (
          <small key={x.period}>
            {x.period} · {x.state}
          </small>
        ))}
        <div className="cc-tools">
          <button onClick={() => go("settings", "health")}>
            {t(adminAr.Diagnostics, "Diagnostics")}
          </button>
          <button onClick={() => go("security", "activity")}>
            {t(adminAr.Audit_log, "Audit log")}
          </button>
          <button onClick={() => go("settings", "contact")}>SMTP</button>
        </div>
      </section>
      <section>
        <h2>{t(adminAr.Links_and_TLS, "Links and TLS")}</h2>
        <button disabled={run.isPending} onClick={() => run.mutate()}>
          {run.isPending ? "…" : t(adminAr.Check_now, "Check now")}
        </button>
        {run.isError && (
          <p role="alert">{t(adminAr.Check_failed, "Check failed")}</p>
        )}
        {run.data?.map((x, i) => (
          <p key={i}>
            {x.name} ·{" "}
            {x.code === 0
              ? t(adminAr.No_approved_URL, "No approved URL")
              : x.code < 0
                ? t(adminAr.Unreachable, "Unreachable")
                : "HTTP " +
                  x.code +
                  " · " +
                  x.ms +
                  " ms · TLS " +
                  x.days +
                  t(adminAr.days2, " days")}
          </p>
        ))}
        <h3>{t(adminAr.Contact_form_test, "Contact form test")}</h3>
        <p>
          {t(
            adminAr.This_tab_only_Preview_without_sending_saving,
            "This tab only. Preview without sending, saving or counting a visit.",
          )}
        </p>
        <button
          onClick={() => {
            sessionStorage.setItem("e20e-test", "1");
            location.assign("/contact");
          }}
        >
          {t(adminAr.Start_test, "Start test")}
        </button>
        <button onClick={() => sessionStorage.removeItem("e20e-test")}>
          {t(adminAr.End_test, "End test")}
        </button>
      </section>
    </div>
  );
}
