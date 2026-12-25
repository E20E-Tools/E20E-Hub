import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  Compass,
  Route,
  Scale,
  Settings2,
  Users,
  Film,
  Bot,
  ArrowUpRight,
  X,
  Layers,
  Check,
  ChevronRight,
  ChevronLeft,
  Heart,
} from "lucide-react";
import type { Product, SiteSettings } from "@/lib/catalog";
import {
  goals,
  roles,
  levels,
  byRole,
  readPrefs,
  savePrefs,
  prefsKey,
  sendBoard,
  io,
  cases,
  recommend,
  type Preferences,
  type Robot,
  type Screen,
} from "@/lib/experience";
import { useMyTools } from "@/lib/use-my-tools";
import { featureEnabled } from "@/lib/site-features";
import { openAssistantWindow } from "@/lib/assistant-events";
import { storyFor } from "@/themes/legacy-to-digital/family-stories";
import { countHome } from "@/lib/home-events";
import "./discovery.css";

export function Discovery({
  products,
  settings,
  ar,
}: {
  products: Product[];
  settings: SiteSettings;
  ar: boolean;
}) {
  const cfg = settings.designTheme.experience ?? {},
    off = cfg.off ?? [];
  const lang = ar ? "ar" : "en",
    l = ar ? 0 : 1,
    t = (a: string, b: string) => (ar ? a : b);
  const data = products.flatMap((p) => {
    const s = storyFor(p.id);
    return s ? [{ p, n: s.name as Robot, s: s[lang] }] : [];
  });
  const find = (n: Robot) => data.find((x) => x.n === n);
  const tools = useMyTools();
  const [screen, page] = useState<Screen>("menu"),
    [role, setRole] = useState(-1),
    [goal, setGoal] = useState(-1),
    [level, setLevel] = useState(-1),
    [step, next] = useState(0);
  const [prefs, setPrefs] = useState<Preferences>({}),
    [active, setActive] = useState(-1),
    [part, move] = useState(0),
    [clear, confirmClear] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [light, setLight] = useState(false);
  const plan = (cfg.cases ?? cases)[active];
  const name = plan?.tools[part];
  const selected = data.filter((x) => tools.compare.includes(x.p.id));
  const enabled = (key: Screen) =>
    key === "menu" ||
    key === "family" ||
    (key === "guide"
      ? !off.includes("assistant") &&
        featureEnabled(settings.featureFlags, "assistant")
      : key === "prefs"
        ? !off.includes("preferences")
        : !off.includes(key) &&
          (key !== "compare" ||
            featureEnabled(settings.featureFlags, "compare")) &&
          (key !== "advisor" ||
            featureEnabled(settings.featureFlags, "recommendations")));
  const end = () => {
    setActive(-1);
    sendBoard({ type: "reset" });
  };
  const open = (v: Screen) => {
    if (!enabled(v)) return;
    end();
    page(v);
    confirmClear(false);
    next(0);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  };
  const close = () => dialog.current?.close();
  const act = (type: "goals" | "tour") => {
    close();
    sendBoard({ type });
  };
  const ask = (draft?: string) => {
    close();
    openAssistantWindow(draft);
  };
  const show = (n: Robot) => {
    close();
    setActive(-1);
    sendBoard({ type: "inspect", name: n });
  };
  const run = (i: number) => {
    close();
    move(0);
    setActive(i);
    requestAnimationFrame(() =>
      document
        .querySelector(".s-home .ld-stage")
        ?.scrollIntoView({ block: "center" }),
    );
  };
  useEffect(() => {
    const update = () => {
      setPrefs(readPrefs());
      try {
        setLight(localStorage.getItem("ea-family-light") === "1");
      } catch {}
    };
    update();
    const onOpen = (e: Event) => open((e as CustomEvent<Screen>).detail);
    const stop = () => setActive(-1);
    const suggest = (e: Event) => {
      const picked = storyFor((e as CustomEvent<string>).detail);
      if (picked && enabled("guide"))
        sendBoard({ type: "focus", name: picked.name });
    };
    window.addEventListener("family-suggestion", suggest);
    window.addEventListener("family-discover", onOpen);
    window.addEventListener("family-stop", stop);
    window.addEventListener(prefsKey, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("family-discover", onOpen);
      window.removeEventListener("family-stop", stop);
      window.removeEventListener("family-suggestion", suggest);
      window.removeEventListener(prefsKey, update);
      window.removeEventListener("storage", update);
    };
  }, [settings]);
  useEffect(() => {
    const home = dialog.current?.closest<HTMLElement>(".s-home");
    if (home) {
      home.dataset["appearance"] = off.includes("preferences")
        ? "light"
        : (prefs.mode ?? "system");
    }
  }, [prefs.mode, settings]);
  useEffect(() => {
    if (!name || !plan) return;
    sendBoard({ type: "focus", name, links: plan.tools });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [name, active, part]);
  const titles: Record<Screen, string> = {
    menu: t("عائلة المنتجات", "Product family"),
    family: t("تعرّف على الروبوتات", "Meet the robots"),
    advisor: t("ما الأداة المناسبة لك؟", "Which tool fits your needs?"),
    roles: t("حسب وظيفتك", "By role"),
    scenarios: t("سيناريوهات العمل", "Business scenarios"),
    compare: t("قارن المنتجات", "Compare products"),
    guide: t("دليل أرشي", "Archi’s guide"),
    prefs: t("تفضيلات العرض", "Display preferences"),
  };
  const tab = (k: Screen, icon: React.ReactNode) =>
    enabled(k) && (
      <button type="button" onClick={() => open(k)}>
        {icon}
        {titles[k]}
        {k === "compare" && selected.length > 0 && <b>{selected.length}</b>}
      </button>
    );
  const status = (p: Product) =>
    p.comingSoon ? t("قريبًا", "Coming soon") : t("متاح الآن", "Available");
  const card = (n: Robot, i: number) => {
    const item = find(n);
    if (!item) return null;
    const { p, s } = item;
    return (
      <div key={n} className="dx-choice">
        <button type="button" onClick={() => show(n)}>
          <img src={"/family/" + n + ".webp"} alt="" loading="lazy" />
          <span>
            <strong>
              {i + 1} · {n}
            </strong>{" "}
            <small data-soon={p.comingSoon}>{status(p)}</small>
            <span>{s.benefit}</span>
          </span>
          <ArrowUpRight />
        </button>
        {featureEnabled(settings.featureFlags, "myTools") && (
          <button
            type="button"
            aria-pressed={tools.favorites.includes(p.id)}
            aria-label={t("المفضلة", "Favourite") + " " + n}
            onClick={() => tools.toggleFavorite(p.id)}
          >
            <Heart />
          </button>
        )}
      </div>
    );
  };
  const results = recommend(
    role,
    goal,
    level,
    data.filter((x) => !x.p.comingSoon).map((x) => x.n),
    cfg,
  );
  const options = [roles, goals, levels][step];
  const question = [
    t("ما دورك؟", "What is your role?"),
    t("ما أولويتك؟", "What is your priority?"),
    t("أين وصلت مؤسستك؟", "How far along are you?"),
  ][step];
  const reply = (i: number) => {
    if (step === 1 && i >= 0) countHome("goal_" + i);
    [setRole, setGoal, setLevel][step]?.(i);
    next(step + 1);
  };
  const moveIcon = ar ? <ChevronLeft /> : <ChevronRight />;
  const stage =
    plan && typeof document !== "undefined"
      ? document.querySelector(".s-home .ld-stage[data-living]")
      : null;
  const reset = () => {
    try {
      for (const k of [prefsKey, "ea-family-light", "e20e-language"])
        localStorage.removeItem(k);
      document.cookie = "e20e-language=; Max-Age=0; Path=/";
    } catch {}
    tools.clearCompare();
    tools.clearFavorites();
    setRole(-1);
    setGoal(-1);
    setLevel(-1);
    confirmClear(false);
    sendBoard({ type: "light", name: "reset" });
    window.dispatchEvent(new Event(prefsKey));
  };
  return (
    <section className="dx" dir={ar ? "rtl" : "ltr"} aria-label={titles.menu}>
      {plan &&
        name &&
        stage &&
        createPortal(
          <div className="dx dx-overlay" dir={ar ? "rtl" : "ltr"}>
            <div className="dx-step" aria-live="polite">
              <button
                type="button"
                aria-label={t("إنهاء", "End")}
                onClick={end}
              >
                <X />
              </button>
              <div>
                <small>
                  {plan.title[l]} · {part + 1}/{plan.tools.length}
                </small>
                <strong>
                  {name} · {find(name) && status(find(name)!.p)}
                </strong>{" "}
                {io[name][0][l]} {ar ? "←" : "→"} {io[name][1][l]}
              </div>
              <button type="button" onClick={() => show(name)}>
                {t("التفاصيل", "Details")}
              </button>
              <button
                type="button"
                disabled={part === 0}
                onClick={() => move(part - 1)}
              >
                {t("السابق", "Back")}
              </button>
              <button
                type="button"
                onClick={() =>
                  part === plan.tools.length - 1 ? end() : move(part + 1)
                }
              >
                {part === plan.tools.length - 1
                  ? t("إنهاء", "Finish")
                  : t("التالي", "Next")}
                {moveIcon}
              </button>
            </div>
          </div>,
          stage,
        )}
      <nav aria-label={titles.menu}>
        {tab("advisor", <Compass />)}
        {tab("roles", <Users />)}
        {tab("scenarios", <Route />)}
        {tab("compare", <Scale />)}
        {tab("prefs", <Settings2 />)}
      </nav>
      <dialog
        ref={dialog}
        aria-label={titles[screen]}
        className="dx-dialog"
        onClose={() => confirmClear(false)}
      >
        <div className="dx-head">
          <button type="button" onClick={() => open("menu")}>
            <span dir="ltr">∞ E20E.Tools</span>
          </button>
          <button
            type="button"
            aria-label={t("إغلاق", "Close")}
            onClick={close}
          >
            <X />
          </button>
        </div>
        <h2>{titles[screen]}</h2>
        {screen === "menu" && (
          <div className="dx-grid">
            {!off.includes("goals") && (
              <button type="button" onClick={() => act("goals")}>
                <Compass />
                {t("اختر هدفك", "Find a tool")}
              </button>
            )}
            {tab("family", <Layers />)}
            <button
              type="button"
              onClick={() => {
                close();
                document
                  .querySelector<HTMLButtonElement>(".nx-head .ea-film-icon")
                  ?.click();
              }}
            >
              <Film />
              {t("شاهد فيلم المنظومة", "Watch the family film")}
            </button>
            {!off.includes("tour") && (
              <button type="button" onClick={() => act("tour")}>
                <Route />
                {prefs.toured
                  ? t("أعد الجولة", "Replay tour")
                  : t("جولة مع أرشي", "Tour with Archi")}
              </button>
            )}
            {tab("compare", <Scale />)}
            {tab("guide", <Bot />)}
            {tab("advisor", <Compass />)}
            {tab("scenarios", <Route />)}
          </div>
        )}
        {screen === "family" && data.map((x, i) => card(x.n, i))}
        {screen === "advisor" &&
          (options ? (
            <>
              <p>
                {step + 1}/3 · {question}
              </p>
              <progress value={step + 1} max={3} />
              <div className="dx-grid">
                {options.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={[role, goal, level][step] === i}
                    onClick={() => reply(i)}
                  >
                    {o[l]}
                    {moveIcon}
                  </button>
                ))}
              </div>
              <div className="dx-row">
                {step > 0 && (
                  <button type="button" onClick={() => next(step - 1)}>
                    {t("السابق", "Back")}
                  </button>
                )}
                <button type="button" onClick={() => reply(-1)}>
                  {t("تخطّ", "Skip")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {[roles[role], goals[goal], levels[level]]
                  .filter(Boolean)
                  .map((x) => x?.[l])
                  .join(" · ") ||
                  t(
                    "حدّد اختيارًا واحدًا على الأقل للحصول على توصية",
                    "Choose at least one answer for a recommendation",
                  )}
              </p>
              {results.length > 0 && (
                <small>
                  {t(
                    "ترتيب مقترح يراعي الإتاحة والأولوية. يمكنك استكشاف الأدوات القادمة قبل إطلاقها.",
                    "Suggested order based on relevance and availability. Upcoming tools are previews.",
                  )}
                </small>
              )}
              {results.map(card)}
              <button type="button" onClick={() => next(0)}>
                {t("تعديل الإجابات", "Edit answers")}
              </button>
            </>
          ))}
        {screen === "roles" && (
          <>
            <div className="dx-grid">
              {roles.map((r, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={role === i}
                  onClick={() => setRole(i)}
                >
                  {r[l]}
                </button>
              ))}
            </div>
            {byRole[role]?.map(card)}
          </>
        )}
        {screen === "scenarios" && (
          <>
            <p>
              {t(
                "خطوات عمل مقترحة. لا تُنقل أي بيانات بين التطبيقات تلقائيًا.",
                "Suggested workflows. No data is transferred automatically.",
              )}
            </p>
            {(cfg.cases ?? cases).map((c, i) => (
              <button
                className="dx-path"
                type="button"
                key={i}
                onClick={() => run(i)}
              >
                <span>
                  {c.title[l]}
                  <small dir="ltr">{c.tools.join(" → ")}</small>
                </span>
                {moveIcon}
              </button>
            ))}
          </>
        )}
        {screen === "compare" && (
          <>
            <p>
              {t(
                "اختر منتجين أو ثلاثة للمقارنة",
                "Choose two or three products",
              )}{" "}
              · {selected.length}/3
            </p>
            <div className="dx-row">
              {data.map(({ n, p }) => {
                const on = tools.compare.includes(p.id);
                return (
                  <button
                    type="button"
                    key={n}
                    disabled={!on && tools.compare.length >= 3}
                    aria-pressed={on}
                    onClick={() => {
                      tools.toggleCompare(p.id);
                      if (!on) countHome("compare_" + n);
                    }}
                  >
                    {on && <Check />}
                    {n}
                  </button>
                );
              })}
              {tools.compare.length > 0 && (
                <button type="button" onClick={() => tools.clearCompare()}>
                  {t("مسح", "Clear")}
                </button>
              )}
            </div>
            {selected.length >= 2 && (
              <div className="dx-table" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("المنتج", "Product")}</th>
                      {selected.map((x) => (
                        <th key={x.n}>{x.n}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      t("الإتاحة", "Availability"),
                      t("الهدف", "Purpose"),
                      t("التحدي", "Problem"),
                      t("المستخدم", "Audience"),
                      t("المدخلات", "Inputs"),
                      t("المخرجات", "Outputs"),
                      t("يكمل عمل", "Works alongside"),
                      t("التفاصيل", "Details"),
                    ].map((label, i) => (
                      <tr key={i}>
                        <th>{label}</th>
                        {selected.map(({ p, n, s }) => (
                          <td key={n}>
                            {
                              [
                                status(p),
                                s.role,
                                s.problem,
                                roles
                                  .filter((_, j) => byRole[j]?.includes(n))
                                  .map((r) => r[l])
                                  .join(" · "),
                                io[n][0][l],
                                io[n][1][l],
                                byRole
                                  .filter((row) => row.includes(n))
                                  .flat()
                                  .filter(
                                    (v, k, a) => v !== n && a.indexOf(v) === k,
                                  )
                                  .join(" · "),
                                <button type="button" onClick={() => show(n)}>
                                  {t("استكشف", "Explore")}
                                </button>,
                              ][i]
                            }
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
        {screen === "guide" && (
          <>
            <p>
              {t(
                "اسحب المقبض لمقارنة الملفات القديمة بالحلول الرقمية. اختر شخصية لتعرف دورها، أو اسألني عن منتجات الموقع.",
                "Drag the handle to compare legacy files with digital tools. Select a robot to learn its role or ask about the products.",
              )}
            </p>
            <div className="dx-row">
              <button type="button" onClick={() => ask()}>
                <Bot />
                {t(
                  "اسأل أرشي أو تواصل مع الدعم",
                  "Ask Archi or contact support",
                )}
              </button>
              {selected.length >= 2 && enabled("compare") && (
                <button
                  type="button"
                  onClick={() =>
                    ask(
                      t("ما الفرق بين ", "What is the difference between ") +
                        selected.map((x) => x.n).join(" / ") +
                        "?",
                    )
                  }
                >
                  {t("اشرح المقارنة", "Explain comparison")}
                </button>
              )}
            </div>
            <div className="dx-grid">
              {data.map(({ n }) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => {
                    close();
                    sendBoard({ type: "focus", name: n });
                    document
                      .querySelector("#board")
                      ?.scrollIntoView({ block: "center" });
                  }}
                >
                  {n}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </>
        )}
        {screen === "prefs" && (
          <>
            <div className="dx-row">
              {(["light", "dark", "system"] as const).map((mode, i) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={(prefs.mode ?? "system") === mode}
                  onClick={() => savePrefs({ mode })}
                >
                  {
                    [
                      t("نهاري", "Light"),
                      t("ليلي", "Dark"),
                      t("النظام", "System"),
                    ][i]
                  }
                </button>
              ))}
              <button
                type="button"
                aria-pressed={light}
                onClick={() => {
                  sendBoard({ type: "light" });
                  setLight(!light);
                }}
              >
                {t("الوضع الخفيف", "Lightweight mode")}
              </button>
            </div>
            {prefs.last && find(prefs.last) && (
              <button type="button" onClick={() => show(prefs.last!)}>
                {t("آخر منتج", "Last product")} · {prefs.last}
              </button>
            )}
            {featureEnabled(settings.featureFlags, "myTools") &&
              tools.favorites.length > 0 && (
                <>
                  <h3>{t("المفضلة", "Favourites")}</h3>
                  {data
                    .filter((x) => tools.favorites.includes(x.p.id))
                    .map((x, i) => card(x.n, i))}
                </>
              )}
            <div className="dx-row">
              <button
                type="button"
                onClick={() => (clear ? reset() : confirmClear(true))}
              >
                {clear
                  ? t(
                      "تأكيد مسح المفضلة والمقارنة واللغة وتفضيلات العرض",
                      "Confirm clearing favourites, comparison, language and display preferences",
                    )
                  : t("مسح التفضيلات", "Clear preferences")}
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
