import { adminAr } from "@/lib/admin-workspace-copy";
import { lazy, Suspense, useState } from "react";
import { type Stats, type T, download } from "./command-model";
import { toast } from "sonner";
const Geo = lazy(() => import("./command-map"));
export function Bars({ rows, t }: { rows: [string, number][]; t: T }) {
  const max = Math.max(...rows.map((x) => x[1]), 1);
  return (
    <div>
      {rows.length ? (
        rows.map(([k, n]) => (
          <div key={k} className="cc-bar">
            <span>{k}</span>
            <div>
              <i style={{ width: (100 * n) / max + "%" }} />
            </div>
            <b>{n}</b>
          </div>
        ))
      ) : (
        <small>{t(adminAr.No_data_in_period, "No data in period")}</small>
      )}
    </div>
  );
}
export function Products({
  a,
  t,
  filter,
}: {
  a: Stats;
  t: T;
  filter: (id: string) => void;
}) {
  return (
    <div className="cc-table">
      <table>
        <thead>
          <tr>
            {a.rows[1]!.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {a.products.map((p) => (
            <tr key={p.name}>
              <td>
                <button disabled={!p.id} onClick={() => p.id && filter(p.id)}>
                  <img src={"/family/" + p.name + ".webp"} alt="" />
                  {p.name}
                </button>
              </td>
              <td>{p.views}</td>
              <td dir="ltr" className={p.delta < 0 ? "cc-negative" : ""}>
                {p.delta > 0 ? "+" : ""}
                {p.delta}
              </td>
              <td>{p.compare}</td>
              <td>{p.launch}</td>
              <td>{p.requests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Report({
  a,
  t,
  filter,
}: {
  a: Stats;
  t: T;
  filter: (id: string) => void;
}) {
  const [cell, set] = useState("");
  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const m of a.metrics)
    if (m.dimension === "hour") {
      const row = heat[new Date(m.day).getUTCDay()]!;
      row[+m.label] = (row[+m.label] ?? 0) + m.hits;
    }
  const max = Math.max(1, ...heat.flat());
  const week = t(
    adminAr.Sun_Mon_Tue_Wed_Thu_Fri_Sat,
    "Sun Mon Tue Wed Thu Fri Sat",
  ).split(" ");
  const daily = heat.map(row => row.reduce((sum, n) => sum + n, 0));
  const peak = Math.max(1, ...daily);
  const heading = (audience: boolean) => (
    <div className="cc-paper-head">
      <div>
        <b dir="ltr">E20E.Tools</b>
        <strong>{audience ? t("الجمهور ومصادر الزيارات", "Audience & acquisition") : t("تقرير الأداء", "Performance report")}</strong>
      </div>
      <div>
        <span>{audience ? t("تحليل الزيارات", "Traffic analysis") : t("أداء المنتجات", "Product performance")}</span>
        <bdi dir="ltr">{a.w.start} — {a.w.end}</bdi>
      </div>
    </div>
  );
  const save = (x: boolean) =>
    download(a.rows, x, t("ar", "en") === "ar").catch(() =>
      toast.error(t(adminAr.Export_failed, "Export failed")),
    );
  return (
    <div className="cc-report">
      {heading(false)}
      <div className="cc-paper-kpi">
        {a.funnel.slice(0, 4).map(([label, value]) => (
          <div key={label}><span>{label}</span><b>{value}</b></div>
        ))}
      </div>
      <div className="cc-tools">
        <h2>
          E20E · {t(adminAr.Performance, "Performance")} · {a.w.start} —{" "}
          {a.w.end}
        </h2>
        <button onClick={() => save(false)}>CSV</button>
        <button onClick={() => save(true)}>Excel</button>
        <button className="cc-primary" onClick={() => window.print()}>
          PDF / {t(adminAr.Print, "Print")}
        </button>
      </div>
      <section>
        <h3>
          {t(
            adminAr.Products_change_vs_prior_period,
            "Products · change vs prior period",
          )}
        </h3>
        <Products a={a} t={t} filter={filter} />
      </section>
      <div className="cc-grid">
        <section>
          <h3>{t(adminAr.Customer_journey, "Customer journey")}</h3>
          <Bars rows={a.funnel} t={t} />
          <small>
            {t(
              adminAr.Independent_counts_Repeat_actions_possible_no_individual,
              "Independent counts. Repeat actions possible, no individual tracking.",
            )}
          </small>
          <h3>{t(adminAr.Request_topics, "Request topics")}</h3>
          <Bars rows={a.topics.map((x) => [x.name, x.total])} t={t} />
        </section>
        <section>
          <h3>
            {t(adminAr.Interaction_completion, "Interaction & completion")}
          </h3>
          <Bars rows={a.signals} t={t} />
          {[
            [0, 1],
            [2, 3],
            [4, 5],
            [6, 7],
            [9, 10],
          ].map(([i, j]) => {
            const [name, den] = a.signals[i!]!;
            return (
              <small key={i}>
                {a.signals[j!]![0]} / {name} ·{" "}
                {den
                  ? ((a.signals[j!]![1] * 100) / den).toFixed(1) + "%"
                  : "—"}{" "}
              </small>
            );
          })}
        </section>
      </div>
      {heading(true)}
      <div className="cc-grid cc-audience">
        <section>
          <h3>{t(adminAr.Visit_locations, "Visit locations")}</h3>
          <Suspense fallback="…">
            <Geo rows={a.group("country")} t={t} />
          </Suspense>
        </section>
        <section>
          <h3>{t(adminAr.Visit_starts_Riyadh, "Visit starts · Riyadh")}</h3>
          <div className="cc-heat" dir="ltr">
            {week.map((day, i) => (
              <div key={day}>
                <span>{day}</span>
                {heat[i]!.map((n, h) => {
                  const s = day + " · " + h + ":00 · " + n;
                  return (
                    <button
                      key={h}
                      title={s}
                      aria-label={s}
                      style={{
                        background:
                          "rgba(0,158,131," + (0.07 + (0.93 * n) / max) + ")",
                      }}
                      onClick={() => set(s)}
                      onFocus={() => set(s)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="cc-paper-hours" dir="ltr"><span>00:00</span><span>12:00</span><span>23:00</span></div>
          <output>{cell || "00:00 — 23:00"}</output>
          <h3>{t(adminAr.Source, "Source")}</h3>
          <Bars rows={a.group("source")} t={t} />
        </section>
        {["device", "browser", "language", "archi_topic"].map((dim, i) => (
          <section key={dim}>
            <h3>
              {
                t(
                  adminAr.Devices_Browsers_Browser_language_Archi_question_topics,
                  "Devices|Browsers|Browser language|Archi question topics",
                ).split("|")[i]
              }
            </h3>
            <Bars rows={a.group(dim)} t={t} />
          </section>
        ))}
      </div>
      <div className="cc-paper-days">
        <h3>{t("بدايات الزيارات حسب يوم الأسبوع", "Visit starts by weekday")}</h3>
        <div>
          {daily.map((n, i) => (
            <div key={i}>
              <b>{n}</b>
              <i style={{ height: (72 * n) / peak }} />
              <span>{week[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <small>
        {t(
          adminAr.New_metrics_start_at_activation_Privacy_choices,
          "New metrics start at activation. Privacy choices and retention affect coverage.",
        )}
      </small>
    </div>
  );
}
