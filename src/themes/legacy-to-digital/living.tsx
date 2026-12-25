import { useState, useCallback, useEffect, useRef } from "react";
import {
  Compass,
  Route,
  X,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  Leaf,
} from "lucide-react";
import "./living.css";
import {
  discover,
  savePrefs,
  prefsKey,
  type Experience,
  type BoardAction,
} from "@/lib/experience";
import { countHome } from "@/lib/home-events";

const profiles: Record<
  string,
  [string, string, string, string, string, string]
> = {
  Nouri: [
    "أربط أهدافك بقدرات المؤسسة",
    "I connect strategy to business capabilities",
    "Mimari",
    "حوّل القدرات إلى مخطط",
    "Map the capabilities",
    "M4 10L24 2 44 10 24 18Z M4 19L24 27 44 19M4 28L24 36 44 28",
  ],
  Mimari: [
    "أرسم لك روابط الأنظمة",
    "I map how your systems connect",
    "Marji",
    "حدّد التطبيقات على المخطط",
    "Identify applications on the map",
    "M16 2H32V12H16ZM24 12V20M10 26V20H38V26M3 26H17V36H3ZM31 26H45V36H31Z",
  ],
  Marsadi: [
    "أساعدك في تقييم التقنيات",
    "I help evaluate technologies",
    "Marji",
    "اعرف التطبيقات المتأثرة",
    "Find affected apps",
    "M24 2a17 17 0 1 0 .01 0M24 10a9 9 0 1 0 .01 0M24 19L39 10M15 24h2",
  ],
  Marji: [
    "أكشف التكرار في محفظة التطبيقات",
    "I spot duplicate applications",
    "Mizani",
    "قدّر تكلفة التكرار",
    "Estimate duplication costs",
    "M4 3H21V17H4ZM27 3H44V17H27ZM4 22H21V36H4ZM27 22H44V36H27Z",
  ],
  Mulhimi: [
    "أحوّل الفكرة إلى مبادرة",
    "I turn ideas into initiatives",
    "Muhaki",
    "اختبر أثر المبادرة",
    "Test the impact",
    "M8 23C8 18 3 18 3 11A9 9 0 0 1 21 11C21 18 16 18 16 23ZM9 28H15M24 16H33M28 11L33 16 28 21M27 25H45V37H27ZM31 31L35 34 41 28",
  ],
  Mizani: [
    "أوضّح لك أين تذهب الميزانية",
    "I show where your IT budget goes",
    "Muhaki",
    "قارن سيناريوهات الإنفاق",
    "Compare spending scenarios",
    "M4 36H44M9 31V23H14V31M22 31V16H27V31M35 31V10H40V31M4 17L16 9 23 11 39 2",
  ],
  Manhaji: [
    "أنظّم مراحل تطبيق إطار البنية",
    "I organise framework adoption",
    "Nouri",
    "اربط المراحل بأهداف المؤسسة",
    "Link stages to business goals",
    "M24 35Q15 29 3 32V6Q14 3 24 9Q34 3 45 6V32Q34 29 24 35V9M9 13H17M9 19H17M29 19L33 23 40 14",
  ],
  Muhaki: [
    "أقارن أثر قرارين قبل التنفيذ",
    "I compare two scenarios before rollout",
    "Mizani",
    "راجع تكلفة كل بديل",
    "Review each option’s cost",
    "M2 34V20H10V11H19V34ZM10 20V34M29 34V4H38V15H46V34ZM38 15V34M21 20H27",
  ],
};
const goals = [
  ["خفض التكلفة", "Reduce costs", "Mizani", "Marji", "Muhaki"],
  ["تخطيط البنية", "Plan architecture", "Nouri", "Mimari", "Manhaji"],
  ["تقييم التقنيات", "Evaluate technology", "Marsadi", "Marji"],
  ["ترشيد التطبيقات", "Optimise apps", "Marji", "Mimari", "Mizani"],
  ["محاكاة قرار", "Simulate decisions", "Muhaki", "Mizani"],
  ["تطوير فكرة", "Develop an idea", "Mulhimi", "Muhaki"],
];
export function Signal({ name }: { name: string }) {
  const data = profiles[name];
  if (!data) return null;
  return (
    <svg
      className="lv-signal"
      viewBox="0 0 48 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path pathLength="1" d={data[5]} />
      {name === "Marsadi" && (
        <path
          className="lv-scan"
          d="M24 19L40 19A16 16 0 0 0 36 8Z"
          fill="#70fcd755"
        />
      )}
    </svg>
  );
}
type Member = { id: string; name: string; soon: boolean };
export function useFamily(
  members: Member[],
  ar: boolean,
  enabled: boolean,
  running: boolean,
  full: boolean,
  reveal: () => void,
  inspect: (id: string) => void,
  canPlay: boolean,
  cfg: Experience = {},
  menu = false,
) {
  const [step, setStep] = useState(-1),
    [goal, choose] = useState(-1),
    [paused, pause] = useState(false),
    [light, save] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const touring = step >= 0,
    selected = goals[goal],
    current = members[step];
  const off = cfg.off ?? [];
  const [highlight, mark] = useState<BoardAction | null>(null);
  const stop = () => {
    mark(null);
    if (enabled) window.dispatchEvent(new Event("family-stop"));
    setStep(-1);
    choose(-1);
  };
  useEffect(() => {
    if (!enabled) return;
    try {
      save(
        (localStorage.getItem("ea-family-light") ??
          (navigator.hardwareConcurrency <= 2 ? "1" : "0")) === "1",
      );
    } catch {}
  }, [enabled]);
  useEffect(() => {
    if (!full) stop();
  }, [full]);
  useEffect(() => {
    if (!touring || paused || !running || light || !canPlay) return;
    const id = setTimeout(
      () => (step + 1 < members.length ? setStep(step + 1) : pause(true)),
      6800,
    );
    return () => clearTimeout(id);
  }, [step, touring, running, paused, members.length, light, canPlay]);
  useEffect(() => {
    if (!touring && !selected) return;
    panel.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !dialog.current?.open) {
        stop();
        trigger.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [touring, selected]);
  useEffect(() => {
    if (current && step === members.length - 1) {
      savePrefs({ toured: true });
      countHome("finished", true);
    }
  }, [step, members.length, current?.id]);
  const start = () => {
    stop();
    countHome("tour", true);
    dialog.current?.close();
    reveal();
    choose(-1);
    pause(false);
    setStep(0);
  };
  const toggle = () => {
    save(!light);
    try {
      localStorage.setItem("ea-family-light", light ? "0" : "1");
    } catch {}
    window.dispatchEvent(new Event(prefsKey));
  };
  useEffect(() => {
    if (!enabled) return;
    const listen = (e: Event) => {
      const action = (e as CustomEvent<BoardAction>).detail;
      if (action.type === "light") {
        if (action.name === "reset") save(false);
        else toggle();
        return;
      }
      if (action.type === "reset") {
        stop();
        return;
      }
      if (action.type === "goals") {
        open();
        return;
      }
      if (action.type === "tour") {
        start();
        return;
      }
      const target = members.find((x) => x.name === action.name);
      if (!target) return;
      if(action.name&&!action.links)window.dispatchEvent(new Event("family-stop"));
      setStep(-1);
      choose(-1);
      reveal();
      if (action.type === "inspect") {
        mark(null);
        inspect(target.id);
      } else {
        mark(action);
        if (!action.links)
          trigger.current
            ?.closest(".ld-stage")
            ?.scrollIntoView({ block: "center" });
      }
    };
    window.addEventListener("family-board", listen);
    return () => window.removeEventListener("family-board", listen);
  });
  const text = (a: string, b: string) => (ar ? a : b);
  const open = () => {
    if(off.includes("goals"))return;
    stop();
    dialog.current?.showModal();
  };
  const close = () => {
    stop();
    trigger.current?.focus({ preventScroll: true });
  };
  const info = current && profiles[current.name];
  const tour = text("جولة مع أرشي", "Tour with Archi");
  const question = text(
    "ماذا تريد أن تحقق اليوم؟",
    "What do you want to achieve today?",
  );
  const exit = text("إغلاق", "Close");
  const related = useCallback(
    (name: string | undefined, active?: string) =>
      !!name &&
      (highlight?.links?.includes(name) ||
        selected?.slice(2).includes(name) ||
        profiles[active ?? ""]?.[2] === name),
    [selected, highlight],
  );
  const controls = (
    <>
      <button
        type="button"
        ref={trigger}
        tabIndex={touring || selected ? -1 : 0}
        hidden={off.includes("hub")&&off.includes("goals")} className="lv-hub"
        title={menu ? text("عائلة المنتجات", "Product family") : question}
        aria-label={menu ? text("عائلة المنتجات", "Product family") : question}
        onClick={menu && !off.includes("hub") ? () => discover("menu") : open}
      />
      <dialog
        className="lv-dialog"
        ref={dialog}
        dir={ar ? "rtl" : "ltr"}
        aria-label={question}
      >
        <button
          type="button"
          aria-label={exit}
          className="lv-x"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <strong dir="ltr">E20E.Tools</strong>
        <h2>{question}</h2>
        <div className="lv-goals">
          {goals.map((g, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                dialog.current?.close();
                reveal();
                setStep(-1);
                choose(i);
                countHome("goal_" + i);
              }}
            >
              {g[ar ? 0 : 1]}
              <small dir="ltr">{g.slice(2).join(" · ")}</small>
            </button>
          ))}
        </div>
        <div className="lv-actions">
          <button hidden={off.includes("tour")} type="button" onClick={start}>
            <Route />
            {tour}
          </button>
          <button type="button" aria-pressed={light} onClick={toggle}>
            <Leaf />
            {text("الوضع الخفيف", "Lightweight mode")}
          </button>
        </div>
      </dialog>
    </>
  );
  const bar = (
    <div className="lv-zone" dir={ar ? "rtl" : "ltr"}>
      {(current && info) || selected ? (
        <div
          tabIndex={-1}
          ref={panel}
          className="lv-panel"
          onFocus={(e) => {
            if (
              e.target !== e.currentTarget &&
              e.target.matches(":focus-visible")
            )
              pause(true);
          }}
        >
          <button
            className="lv-x"
            type="button"
            aria-label={exit}
            onClick={close}
          >
            <X />
          </button>
          {current && info ? (
            <>
              <div aria-live="polite">
                <b dir="ltr">
                  Archi · {step + 1}/{members.length} · {current.name}
                </b>{" "}
                {info[ar ? 0 : 1]}
                <small>
                  {info[ar ? 3 : 4]} · {info[2]}
                </small>
              </div>
              <div className="lv-actions">
                <button
                  type="button"
                  aria-label={text("السابق", "Previous")}
                  disabled={!step}
                  onClick={() => setStep(step - 1)}
                >
                  {ar ? <ChevronRight /> : <ChevronLeft />}
                </button>
                {canPlay && !light && (
                  <button
                    type="button"
                    aria-label={
                      paused
                        ? text("تشغيل", "Play")
                        : text("إيقاف مؤقت", "Pause")
                    }
                    onClick={() => {
                      if (paused && step === members.length - 1) setStep(0);
                      pause(!paused);
                    }}
                  >
                    {paused ? <Play /> : <Pause />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    close();
                    inspect(current.id);
                  }}
                >
                  {current.soon
                    ? text("قريبًا · التفاصيل", "Soon · Details")
                    : text("استكشف", "Explore")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    step + 1 === members.length ? close() : setStep(step + 1)
                  }
                >
                  {step + 1 === members.length
                    ? text("إنهاء", "Finish")
                    : text("التالي", "Next")}
                </button>
              </div>
            </>
          ) : (
            selected && (
              <>
                <b>{selected[ar ? 0 : 1]}</b>
                <div className="lv-actions" dir="ltr">
                  {selected.slice(2).map((n) => {
                    const m = members.find((x) => x.name === n);
                    return (
                      m && (
                        <button
                          type="button"
                          key={n}
                          onClick={() => {
                            close();
                            inspect(m.id);
                          }}
                        >
                          {n}
                          {m.soon && <small>{text("قريبًا", "Soon")}</small>}
                        </button>
                      )
                    );
                  })}
                </div>
              </>
            )
          )}
        </div>
      ) : (
        <>
          <button
            hidden={off.includes("goals")}
            type="button"
            onClick={open}
            aria-label={question}
          >
            <Compass />
            {text("اختر هدفك", "Find a tool")}
          </button>
          <button hidden={off.includes("tour")} type="button" onClick={start}>
            <Route />
            {tour}
          </button>
        </>
      )}
    </div>
  );
  return {
    controls,
    bar,
    related,
    current,
    light,
    stop,
    highlight,
    busy: touring || !!selected,
  };
}
export function Greeting({ name, ar }: { name: string; ar: boolean }) {
  const p = profiles[name];
  return p ? (
    <span className="lv-hello" aria-hidden="true">
      {ar ? "أهلًا، " : "Hi! "}
      {p[ar ? 0 : 1]}
      <small>
        {p[ar ? 3 : 4]} · {p[2]}
      </small>
    </span>
  ) : null;
}
