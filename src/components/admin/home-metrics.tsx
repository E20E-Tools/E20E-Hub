import { adminAr } from "@/lib/admin-workspace-copy";
import { names, goals } from "@/lib/experience";
import { ratio, type JourneyEvent } from "@/lib/journey.shared";
export function HomeMetrics({
  counts: c,
  ar,
}: {
  counts: Record<JourneyEvent, number>;
  ar: boolean;
}) {
  const pct = (n: number, d: number) => (d ? (ratio(n, d) ?? 0) + "%" : "—");
  return (
    <section className="my-4 grid gap-3 rounded-xl border p-4">
      <h3 className="font-bold">
        {ar
          ? adminAr.Homepage_activity_over_30_days
          : "Homepage activity over 30 days"}
      </h3>
      <div>
        {ar ? adminAr.Drag_completion : "Drag completion"}{" "}
        {pct(c.home_transformed, c.home_drag)} ({c.home_transformed}/
        {c.home_drag}) · {ar ? adminAr.Completed_tours : "Tour completion"}{" "}
        {pct(c.home_finished, c.home_tour)} ({c.home_finished}/{c.home_tour})
      </div>
      <table className="text-start text-sm">
        <thead>
          <tr>
            {(ar
              ? [adminAr.Product, adminAr.home_metricsLabel, adminAr.Compare, adminAr.home_metricsLabel2]
              : ["Product", "Explore", "Compare", "Launch"]
            ).map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...names]
            .sort((a, b) => c[`home_view_${b}`] - c[`home_view_${a}`])
            .map((n) => (
              <tr className="text-center" key={n}>
                <th>{n}</th>
                <td>{c[`home_view_${n}`]}</td>
                <td>{c[`home_compare_${n}`]}</td>
                <td>{c[`home_launch_${n}`]}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-2">
        {goals.map((g, i) => (
          <span key={i}>
            {g[ar ? 0 : 1]} · {c[("home_goal_" + i) as JourneyEvent]}
          </span>
        ))}
      </div>
      <small>
        {ar
          ? adminAr.Drag_and_tour_count_once_per_session
          : "Drag and tour count once per session. Other counts reflect permitted actions."}
      </small>
    </section>
  );
}
