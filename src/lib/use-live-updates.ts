import { useEffect, useState } from "react";

// Keep an open conversation live. Quiet dashboards can stop traffic long
// enough for an unused database to sleep, and catch up on interaction.
export function useLiveUpdates(conversation = false) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      const visible = document.visibilityState === "visible" && navigator.onLine !== false;
      setActive(visible);
      if (visible && !conversation) {
        timer = setTimeout(() => setActive(false), 4 * 60_000);
      }
    };
    const events = ["online", "offline", "focus", "pageshow"];
    if (!conversation) events.push("pointerdown", "keydown", "scroll", "wheel");
    for (const name of events) window.addEventListener(name, update, { passive: true, capture: true });
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      clearTimeout(timer);
      for (const name of events) window.removeEventListener(name, update, true);
      document.removeEventListener("visibilitychange", update);
    };
  }, [conversation]);
  return active;
}
