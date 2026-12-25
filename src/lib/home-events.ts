import type { PublicJourneyEvent } from "./journey.shared";
import { metricsAllowed } from "./metrics-consent";
export function countHome(event: string, once = false) {
  if (
    typeof document === "undefined" ||
    !metricsAllowed() ||
    !document.querySelector(".s-home[data-count]")
  )
    return;
  const language = document.documentElement.lang === "ar" ? "ar" : "en";
  void import("./journey-client")
    .then(({ trackJourney }) =>
      trackJourney(("home_" + event) as PublicJourneyEvent, language, {
        oncePerSession: once,
      }),
    )
    .catch(() => {});
}
