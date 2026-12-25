import { metricsAllowed } from "./metrics-consent";
import type { signals } from "./command.shared";
export function trafficSource() {
  if (new URLSearchParams(location.search).has("utm_campaign"))
    return "Campaign";
  if (!document.referrer) return "Direct";
  const h = new URL(document.referrer).hostname;
  if (h === location.hostname) return "Internal";
  if (/(^|\.)(google|bing|duckduckgo|yahoo)\./i.test(h)) return "Search";
  if (/(^|\.)(linkedin|facebook|instagram|twitter|x|t|youtube)\./i.test(h))
    return "Social";
  if (/(^|\.)(dt\.guide|taqnia\.me)$/i.test(h)) return "Partner";
  return "Referral";
}
export function signal(event: (typeof signals)[number]) {
  if (!metricsAllowed()) return;
  void import("./command.functions")
    .then(({ metricSignal }) =>
      metricSignal({
        data: { event, source: event === "visit" ? trafficSource() : "Direct" },
      }),
    )
    .catch(() => {});
}
