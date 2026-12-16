import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Download,
  Shield,
  Undo2,
  Redo2,
  Presentation,
  Moon,
  Sun,
  BookOpen,
  Save,
  FolderOpen,
  LockKeyhole,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { type Study, type Task, budget } from "@/lib/lab-study";
import type { Translate } from "@/lib/lab-topics";
import {
  decision,
  actionPlan,
  quality,
  schedule,
  timeNames,
  time,
  guarded,
  defaults,
  range,
} from "@/lib/muhaki";
import {
  type Revision,
  revisions,
  seal,
  unseal,
  saveLocal,
} from "@/lib/lab-vault";
import { download, excel } from "@/lib/lab-files";
import { advise } from "@/lib/lab-advisor";
import { readAmount } from "@/lib/enterprise-lab";
export type Context = {
  s: Study;
  t: Translate;
  patch: (v: Partial<Study>) => void;
  d: ReturnType<typeof decision>;
};
function Num({
  label,
  v,
  on,
  max = 1e12,
  min = 0,
  integer = false,
}: {
  label: string;
  v: number;
  on: (n: number) => void;
  max?: number;
  min?: number;
  integer?: boolean;
}) {
  const [raw, edit] = useState<string | null>(null);
  const num = readAmount(raw ?? String(v)),
    valid =
      num !== null &&
      num >= min &&
      num <= max &&
      (!integer || Number.isInteger(num));
  return (
    <label>
      {label}
      <input
        dir="ltr"
        inputMode="decimal"
        aria-invalid={!valid}
        value={raw ?? String(+v.toFixed(2))}
        onChange={(e) => {
          edit(e.target.value);
          const n = readAmount(e.target.value);
          if (
            n !== null &&
            n >= min &&
            n <= max &&
            (!integer || Number.isInteger(n))
          )
            on(n);
        }}
        onBlur={() => edit(null)}
      />
      {!valid && (
        <small role="alert">
          {min} – {max}
        </small>
      )}
    </label>
  );
}
export function Controls({
  s,
  t,
  open,
  back,
  forward,
  undo,
  redo,
  night,
  toggleNight,
  present,
  mask,
  toggleMask,
  quick,
  changeMode,
  jump,
  lockedKey,
  password,
  revision,
}: {
  s: Study;
  t: Translate;
  open: (s: Study) => void;
  back: boolean;
  forward: boolean;
  undo: () => void;
  redo: () => void;
  night: boolean;
  toggleNight: () => void;
  present: () => void;
  mask: boolean;
  toggleMask: () => void;
  quick: boolean;
  changeMode: () => void;
  jump: (k: number) => void;
  lockedKey: string;
  password: (str: string) => void;
  revision: number;
}) {
  const [filter, search] = useState("");
  const [panel, show] = useState(""),
    [auto, setAuto] = useState(false),
    [list, history] = useState<Revision[]>([]),
    [note, toast] = useState(""),
    [tour, move] = useState(0);
  const session = useRef(""),
    generation = useRef(0);
  const q = quality(s);
  function refresh() {
    try {
      history(revisions());
    } catch {
      toast(t("التخزين المحلي غير متاح", "Local storage unavailable"));
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    setAuto(false);
    session.current = "";
    generation.current++;
    toast("");
  }, [revision]);
  const warn = t(
    "تعذّر الحفظ أو الفتح. راجع كلمة المرور ومساحة المتصفح.",
    "Unable to save or open. Check password and browser storage.",
  );
  async function save(isAuto: boolean) {
    const token = generation.current;
    try {
      const data = lockedKey ? await seal(s, lockedKey) : JSON.stringify(s);
      if (isAuto && generation.current !== token) return;
      const id = saveLocal(
        s,
        data,
        !!lockedKey,
        isAuto && session.current ? session.current : undefined,
      );
      if (isAuto) session.current = id;
      refresh();
      toast(t("تم الحفظ على الجهاز", "Saved locally"));
    } catch {
      toast(warn);
      setAuto(false);
    }
  }
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => void save(true), 900);
    return () => {
      clearTimeout(timer);
      generation.current++;
    };
  }, [s, auto, lockedKey]);
  function tab(name: string) {
    show(panel === name ? "" : name);
    toast("");
  }
  const guide = t(
    "عرّف المؤسسة واختر مجالًا وأكمل أسئلته.|أدخل إجمالي التكلفة أو استورد Excel ثم قيّم التطبيقات.|اضبط البدائل والاستثمارات والمخاطر.|قارن النتائج وجرّب عدم اليقين واسأل أرشي.|حرّر الخطة واختر دراسة الجدوى أو التقرير المناسب.",
    "Name the organisation and complete an assessment.|Enter annual spend or import Excel, then rate apps.|Edit investments, risks and alternatives.|Compare outcomes, test uncertainty and ask Archi.|Edit the roadmap and export a business case or report.",
  ).split("|");
  return (
    <>
      <div className="mu-tools">
        <button aria-pressed={quick} onClick={changeMode}>
          {quick
            ? t("فتح الوضع المتقدّم", "Open advanced mode")
            : t("الوضع البسيط", "Simple mode")}
        </button>
        <button
          onClick={undo}
          disabled={!back}
          title={t("تراجع", "Undo")}
          aria-label={t("تراجع", "Undo")}
        >
          <Undo2 />
        </button>
        <button
          onClick={redo}
          disabled={!forward}
          title={t("إعادة", "Redo")}
          aria-label={t("إعادة", "Redo")}
        >
          <Redo2 />
        </button>
        <button onClick={() => tab("vault")} aria-expanded={panel === "vault"}>
          <FolderOpen />
          {t("دراساتي", "My studies")} · {list.length}
        </button>
        <button
          onClick={() => {
            move(0);
            if (panel !== "help") jump(0);
            tab("help");
          }}
        >
          <BookOpen />
          {t("جولة", "Tour")}
        </button>
        <button
          onClick={toggleNight}
          aria-label={t("المظهر الليلي", "Dark theme")}
        >
          {night ? <Sun /> : <Moon />}
        </button>
        <button onClick={present}>
          <Presentation />
          {t("عرض آمن", "Present")}
        </button>
        <button onClick={toggleMask} aria-pressed={mask}>
          <Shield />
          {mask
            ? t("إخفاء الهوية مفعّل", "Masked exports")
            : t("إخفاء الأسماء في التقارير", "Mask report names")}
        </button>
      </div>
      <div className="mu-quality">
        <span>
          {t("اكتمال الدراسة", "Completion")} {q.complete}%
        </span>
        <progress max="100" value={q.complete} />
        <span>
          {t("جودة البيانات", "Data quality")} {q.quality}%
        </span>
        <progress max="100" value={q.quality} />
      </div>
      <details>
        <summary>{t("ما الذي ينقص الدراسة؟", "What is missing?")}</summary>
        <p>
          {[
            !s.org && t("اسم المؤسسة", "Organisation"),
            !s.sector && t("القطاع", "Sector"),
            !s.problem && t("المشكلة", "Problem"),
            !s.evidence && t("المصدر", "Source"),
            !s.verified && t("مراجعة البيانات", "Verification"),
            !s.roadmap?.length && t("تخصيص الخطة", "Custom roadmap"),
            s.answers[s.module]!.includes(-1) && t("التقييم", "Assessment"),
            !budget(s).cost && t("التكلفة", "Cost"),
          ]
            .filter(Boolean)
            .join(" · ") || "✓"}
        </p>
        <p>
          {t(
            "الجودة مؤشر للأدلة المتاحة، وليست ضمانًا للنتيجة. 40% لتغطية تقييمات التطبيقات وعملياتها وتقنياتها، و20% لكل من إجابات المجال والمصدر ومراجعة البيانات.",
            "Quality measures evidence, not certainty. 40% portfolio rating, process and technology coverage, 20% each for assessment answers, source and verification.",
          )}
        </p>
      </details>
      {panel === "help" && (
        <div className="mu-pane">
          <b>{tour + 1} / 5</b> · {guide[tour]}
          <div className="dl-actions">
            <button
              onClick={() => {
                if (tour < 4) jump(tour + 1);
                if (tour === 4) show("");
                else move(tour + 1);
              }}
            >
              {tour === 4 ? t("إنهاء", "Finish") : t("التالي", "Next")}
            </button>
            {tour < 4 && (
              <button onClick={() => show("")}>
                {t("تخطي الجولة", "Skip tour")}
              </button>
            )}
          </div>
        </div>
      )}
      {panel === "vault" && (
        <div className="mu-pane">
          <h3>{t("مركز الدراسات والإصدارات", "Study and version centre")}</h3>
          <p>
            {t(
              "كل حفظ يدوي ينشئ إصدارًا جديدًا. الحفظ التلقائي يحدّث مسودة واحدة لهذا العمل. تُحفظ البيانات دون الشعار في هذا المتصفح. اكتب كلمة المرور نفسها قبل فتح ملف مشفّر. فقدانها يعني فقدان الوصول.",
              "Manual saves create versions. Autosave updates one draft for this session. Local copies exclude the logo. Enter the same password before opening encrypted files. Lost passwords cannot be recovered.",
            )}
          </p>
          <label>
            {t(
              "كلمة مرور اختيارية للتشفير · 10 أحرف على الأقل",
              "Optional encryption password · 10 characters minimum",
            )}
            <input
              autoComplete="new-password"
              type="password"
              value={lockedKey}
              onChange={(e) => {
                password(e.target.value);
                setAuto(false);
                session.current = "";
                generation.current++;
              }}
            />
          </label>
          <div className="dl-actions">
            <button
              disabled={!!lockedKey && lockedKey.length < 10}
              onClick={() => save(false)}
            >
              <Save />
              {lockedKey
                ? t("حفظ إصدار مشفّر", "Save encrypted version")
                : t("حفظ إصدار غير مشفّر", "Save unencrypted version")}
            </button>
            <button
              disabled={lockedKey.length < 10}
              onClick={async () => {
                try {
                  download(
                    new Blob([await seal(s, lockedKey)], {
                      type: "application/json",
                    }),
                    "Muhaki-secure.json",
                  );
                } catch {
                  toast(warn);
                }
              }}
            >
              <LockKeyhole />
              {t("تنزيل ملف مشفّر", "Download encrypted file")}
            </button>
            <label>
              <input
                type="checkbox"
                checked={auto}
                disabled={!!lockedKey && lockedKey.length < 10}
                onChange={(e) => setAuto(e.target.checked)}
              />
              {lockedKey
                ? t("حفظ تلقائي مشفّر", "Encrypted autosave")
                : t("حفظ تلقائي غير مشفّر", "Unencrypted autosave")}
            </label>
          </div>
          <input
            type="search"
            placeholder={t(
              "بحث بالعميل أو الفرع",
              "Filter by client or branch",
            )}
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          {list
            .filter((v) =>
              v.name.toLowerCase().includes(filter.trim().toLowerCase()),
            )
            .map((v) => (
              <div className="mu-line" key={v.id}>
                <span>
                  {v.name} · {new Date(v.time).toLocaleString()}
                  {v.locked ? " 🔒" : ""}
                </span>
                <button
                  onClick={async () => {
                    try {
                      const entry = await unseal(v.data, lockedKey);
                      if (
                        window.confirm(
                          t(
                            "استبدال الدراسة الحالية؟",
                            "Replace the current study?",
                          ),
                        )
                      )
                        open(entry);
                    } catch {
                      toast(warn);
                    }
                  }}
                >
                  {t("استعادة", "Restore")}
                </button>
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        t(
                          "حذف هذا الإصدار من جهازك؟",
                          "Delete this version from your device?",
                        ),
                      )
                    ) {
                      if (session.current === v.id) setAuto(false);
                      localStorage.removeItem(v.id);
                      refresh();
                    }
                  }}
                >
                  {t("حذف", "Delete")}
                </button>
              </div>
            ))}
        </div>
      )}
      {note && <small role="status">{note}</small>}
    </>
  );
}
export function Domain({ s, t, d, patch }: Context) {
  const e = d.engine;
  return (
    <div className="mu-pane">
      <h3>
        {d.a.topic.title} · {s.currency}
      </h3>
      <p>
        {t(
          "تقدير مستقل عن سيناريوهات المحفظة، على أساس قيم ثابتة دون خصم. أدخل افتراضاتك قبل الاعتماد.",
          "Separate from portfolio scenarios. Uses constant undiscounted inputs. Enter your assumptions before relying on results.",
        )}
      </p>
      <div className="dl-fields">
        {e.fields.map((f, k) => (
          <Num
            key={f}
            label={f}
            v={e.v[k]!}
            max={k === 1 && [5, 7].includes(s.module) ? 100 : 1e12}
            on={(n) =>
              patch({
                domain: (s.domain ?? defaults(s)).map((row, j) =>
                  j === s.module ? row.map((x, i) => (i === k ? n : x)) : row,
                ),
              })
            }
          />
        ))}
      </div>
      <p>{e.formula}</p>
      {e.valid ? (
        <div className="dl-cards">
          {[
            [e.label, e.extra],
            [t("الاستثمار", "Investment"), e.upfront],
            [
              s.module === 4
                ? t("رصيد الميزانية", "Budget balance")
                : t("صافي الفترة", "Horizon net") + " · " + s.years,
              e.result,
            ],
          ].map(([l, v]) => (
            <div key={l}>
              <small>{l}</small>
              <strong>{d.a.cash(Number(v))}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p role="alert">
          {t(
            "راجع الإجماليات والأعداد الجزئية.",
            "Check counts, totals and parts.",
          )}
        </p>
      )}
    </div>
  );
}
export function Uncertainty({ s, t, d, patch }: Context) {
  const v = range(s),
    m = d.mc;
  return (
    <div className="mu-pane">
      <h3>Monte Carlo · 5,000</h3>
      <p>
        {t(
          "توزيع مثلثي للاستثمار والتوفير مع أحداث مستقلة للتأخير والتجاوز. الافتراضات تخص الدراسة وكل النتائج تقديرية دون خصم.",
          "Triangular savings and investment with independent delay and overrun events. Study-wide assumptions, undiscounted estimates.",
        )}
      </p>
      <div className="dl-fields">
        {(Object.keys(v) as (keyof typeof v)[]).map((k) => (
          <Num
            key={k}
            label={
              {
                low: t("أقل استثمار", "Minimum"),
                likely: t("الاستثمار الأرجح", "Most likely"),
                high: t("أعلى استثمار", "Maximum"),
                delayChance: t("احتمال التأخير %", "Delay probability %"),
                months: t("أشهر إضافية", "Extra months"),
                overrun: t("احتمال التجاوز %", "Overrun probability %"),
                extra: t("حجم التجاوز %", "Overrun size %"),
                spread: t("تذبذب التوفير ±%", "Savings spread ±%"),
                goal: t("هدف الصافي", "Net target"),
              }[k]
            }
            v={v[k]}
            integer={!["low", "likely", "high", "goal"].includes(k)}
            max={
              k === "months"
                ? 12
                : k === "extra"
                  ? 200
                  : ["low", "likely", "high", "goal"].includes(k)
                    ? 1e13
                    : 100
            }
            on={(n) => patch({ uncertainty: { ...v, [k]: n } })}
          />
        ))}
      </div>
      {m ? (
        <div className="dl-cards">
          {[
            [t("بلوغ الهدف", "Target probability"), m.chance],
            ["P10", m.low],
            ["P50", m.median],
            ["P90", m.high],
          ].map(([k, n], i) => (
            <div key={k}>
              <small>{k}</small>
              <strong>
                {d.a.cash(Number(n))}
                {!i ? "%" : ""}
              </strong>
            </div>
          ))}
        </div>
      ) : (
        <p role="alert">
          {t("الأقل ≤ الأرجح ≤ الأعلى", "Minimum ≤ most likely ≤ maximum")}
        </p>
      )}
      <button
        onClick={() => {
          const { uncertainty, ...rest } = s;
          patch({ uncertainty: range(rest) });
        }}
      >
        {t(
          "مواءمة النطاق مع البديل الحالي",
          "Match investment to selected option",
        )}
      </button>
    </div>
  );
}
export function Roadmap({ s, t, d, patch }: Context) {
  const tasks = actionPlan(s, t),
    [current, pick] = useState(0),
    index = Math.min(current, tasks.length - 1),
    task = tasks[index];
  const update = (p: Partial<Task>) =>
    patch({ roadmap: tasks.map((a, k) => (k === index ? { ...a, ...p } : a)) });
  const end = Math.max(1, ...d.tasks.map((a) => a.end));
  return (
    <div className="mu-pane">
      <h3>
        {t("خارطة التنفيذ", "Delivery roadmap")} · {end} {t("يوم", "days")}
      </h3>
      <p>
        {t(
          "اختر شريطًا للتعديل. تبدأ المهام التابعة بعد اكتمال الفترة المخططة للمهمة السابقة.",
          "Select a bar to edit. Dependent work starts after the predecessor’s planned end.",
        )}
      </p>
      {d.tasks.map((v, k) => (
        <button
          className="mu-gantt"
          key={k}
          aria-pressed={index === k}
          onClick={() => pick(k)}
        >
          <span>
            {k + 1}. {v.title}
          </span>
          <span className="mu-track">
            <i
              style={{
                marginInlineStart: (100 * (v.start - 1)) / end + "%",
                width: (100 * v.days) / end + "%",
              }}
            >
              <em style={{ width: v.progress + "%" }} />
            </i>
          </span>
          <bdi>
            {v.start}–{v.end} · {v.progress}%
          </bdi>
        </button>
      ))}
      {task && (
        <div key={index} className="dl-fields">
          <label>
            {t("المهمة / المرحلة", "Task / phase")}
            <input
              maxLength={160}
              value={task.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label>
            {t("المسؤول", "Owner")}
            <input
              value={task.owner}
              maxLength={120}
              onChange={(e) => update({ owner: e.target.value })}
            />
          </label>
          <label>
            {t("بعد المهمة", "Predecessor")}
            <select
              value={task.after}
              onChange={(e) => update({ after: +e.target.value })}
            >
              <option value={-1}>—</option>
              {tasks.slice(0, index).map((v, k) => (
                <option key={k} value={k}>
                  {v.title}
                </option>
              ))}
            </select>
          </label>
          {(["start", "days", "planned", "actual", "progress"] as const).map(
            (key, k) => (
              <Num
                key={key}
                v={task[key]}
                label={
                  [
                    t("أول يوم ممكن", "Earliest start"),
                    t("المدة", "Days"),
                    t("الميزانية", "Planned"),
                    t("المصروف", "Actual"),
                    t("الإنجاز %", "Progress %"),
                  ][k]!
                }
                min={k < 2 ? 1 : 0}
                integer={k < 2 || k === 4}
                max={k < 2 ? 3650 : k === 4 ? 100 : 1e13}
                on={(n) => update({ [key]: n })}
              />
            ),
          )}
        </div>
      )}
      <div className="dl-actions">
        <button
          disabled={tasks.length >= 50}
          onClick={() => {
            pick(tasks.length);
            patch({
              roadmap: [
                ...tasks,
                {
                  title: t("مهمة جديدة", "New task"),
                  owner: "",
                  after: tasks.length - 1,
                  days: 7,
                  start: 1,
                  planned: 0,
                  actual: 0,
                  progress: 0,
                },
              ],
            });
          }}
        >
          + {t("مهمة", "Task")}
        </button>
        <button
          disabled={tasks.length < 2}
          onClick={() => {
            patch({
              roadmap: tasks
                .filter((_, k) => k !== index)
                .map((a) => ({
                  ...a,
                  after:
                    a.after === index
                      ? -1
                      : a.after > index
                        ? a.after - 1
                        : a.after,
                })),
            });
            pick(0);
          }}
        >
          {t("حذف المهمة", "Remove task")}
        </button>
        <button
          onClick={() =>
            excel([d.roadmap], "MUHAKI-Roadmap", t("ar", "en") === "ar")
          }
        >
          Excel ↓
        </button>
      </div>
      <strong>
        {t("انحراف الإنفاق الفعلي عن المخطط", "Actual minus planned")} ·{" "}
        {d.a.cash(tasks.reduce((n, a) => n + a.actual - a.planned, 0))}{" "}
        {s.currency}
      </strong>
    </div>
  );
}
export function Advisor({ s, d, t, src }: Context & { src: string }) {
  const [q, change] = useState(""),
    [last, send] = useState("");
  const prompts = t(
    "أفضل سيناريو|كيف أخفض التكاليف بنسبة 30%؟|ما التطبيقات التي تتطلب مراجعة؟|مخاطر التنفيذ|العائد المالي|عرض تنفيذي",
    "Best scenario|Reduce costs by 30%|Which applications to review?|Implementation risks|ROI|Executive summary",
  ).split("|");
  return (
    <div className="mu-pane">
      <div className="dl-advice">
        <img alt="Archi" src={src} />
        <div>
          <h3>{t("اسأل أرشي عن دراستك", "Ask Archi about this study")}</h3>
          <small>
            {t(
              "مطابقة لغوية محلية وحسابات من دراستك فقط. لا تُرسل الأسئلة إلى خدمة خارجية.",
              "Local language matching and study calculations. No external service receives these questions.",
            )}
          </small>
        </div>
      </div>
      <div className="dl-actions">
        {prompts.map((v) => (
          <button
            key={v}
            onClick={() => {
              change(v);
              send(v);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <form
        className="mu-line"
        onSubmit={(e) => {
          e.preventDefault();
          send(q.trim());
        }}
      >
        <input
          aria-label="Archi"
          value={q}
          maxLength={240}
          onChange={(e) => change(e.target.value)}
          placeholder={prompts[0]}
        />
        <button disabled={!q.trim()}>{t("اسأل", "Ask")}</button>
      </form>
      {last && (
        <p role="status">
          <strong>{last}</strong>
          <br />
          {advise(last, s, d, t)}
        </p>
      )}
    </div>
  );
}
export function Matrix({
  s,
  d,
  t,
  patch,
  index,
  select,
}: Context & { index: number; select: (k: number) => void }) {
  const app = s.rows[index];
  if (!app) return null;
  const counts = timeNames.map(
    (_, k) => s.rows.filter((a) => time(a) === k).length,
  );
  return (
    <div className="mu-pane">
      <h3>TIME · {app.name}</h3>
      <p>
        {t(
          "قيّم من 1 إلى 5. الدرجة 3 فأكثر مرتفعة. التقييم للمراجعة، ولا يعتمد إيقاف أي تطبيق.",
          "Rate 1–5. A score of 3 or more is high. Review only, no retirement is authorised.",
        )}
      </p>
      <div className="dl-fields">
        {(["business", "technical"] as const).map((key, j) => (
          <label key={key}>
            {j
              ? t("الصحة التقنية", "Technical health")
              : t("قيمة الأعمال", "Business value")}
            <select
              value={app[key] ?? 0}
              onChange={(e) => {
                const v = +e.target.value;
                patch({
                  rows: s.rows.map((a, k) =>
                    k === index ? { ...a, [key]: v || undefined } : a,
                  ),
                });
              }}
            >
              <option value="0">—</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="mu-matrix" dir="ltr">
        {[2, 0, 3, 1].map((k) => (
          <section key={k} data-current={time(app) === k}>
            <strong>
              {timeNames[k]} · {counts[k]}
            </strong>
            <div>
              {s.rows.map((a, i) =>
                time(a) === k ? (
                  <button
                    key={a.name}
                    title={
                      a.name +
                      " · " +
                      a.business +
                      "/" +
                      a.technical +
                      " · " +
                      d.a.cash(a.cost)
                    }
                    onClick={() => select(i)}
                    aria-pressed={index === i}
                  >
                    {a.name}
                  </button>
                ) : null,
              )}
            </div>
          </section>
        ))}
      </div>
      <small>
        {t(
          "قيمة الأعمال ↑ · الصحة التقنية → · غير مصنّف",
          "Business value ↑ · Technical health → · Unrated",
        )}{" "}
        {s.rows.length - counts.reduce((a, b) => a + b, 0)}
      </small>
      {guarded(s.rows, app) && (
        <p className="dl-warn">
          {t(
            "تطبيق حرج أو مرتبط بخدمة حرجة. أوقف قرار الإلغاء حتى مراجعة الاعتماديات.",
            "Critical application or downstream service. Hold retirement pending dependency review.",
          )}
        </p>
      )}
    </div>
  );
}
