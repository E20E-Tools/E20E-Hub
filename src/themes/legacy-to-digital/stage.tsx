import {captions,savePrefs,type Robot} from "@/lib/experience"
import {countHome} from "@/lib/home-events"
import { Greeting, Signal, useFamily } from "./living";
import { InfinityHub, infinityLink } from "./infinity";
import { ProductScene } from "./mimari-scene";
import { storyFor } from "./family-stories";
import { featureEnabled } from "@/lib/site-features";
import { Companion } from "@/components/Companion";
import {
  createElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as RPointerEvent,
} from "react";
import type { Product } from "@/lib/catalog";
import {
  Boxes,
  ChartNoAxesCombined,
  CircuitBoard,
  Clock3,
  Layers3,
  Lightbulb,
  Network,
  Radar,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/lib/language";
import { fill } from "@/lib/copy";
import type { StageProps } from "../registry";
import { useStageMotion } from "../use-stage-motion";
import {
  InspectorActions,
  InspectorPanel,
  useInspectorFacts,
  useProductInspector,
} from "../product-inspector";
import {
  cubicPath,

  hubU,
  l2dLayout,
  LEGACY_DESKTOP_FILES,
  legacyFileName,
  legacyKind,
  lerpPoints,
  morphAt,
  sliderKey,
  tangle,
  type Pt,
} from "./model";


const DEMO_KEY = "e20e-l2d-demo";
const REST = 0; // End the transformation on the full product family.

const robots: Record<string, { name: string; en: string; ar: string }> = {
  muhaki: { name: "Muhaki", en: "Enterprise Simulator", ar: "محاكي المؤسسة الرقمية" },
  itari: { name: "Manhaji", en: "Architecture Frameworks", ar: "أطر البنية المؤسسية" },
  manhaji: { name: "Manhaji", en: "Architecture Frameworks", ar: "أطر البنية المؤسسية" },
  archone: { name: "Mimari", en: "Architecture Diagrams", ar: "مخططات البنية" },
  landscape: {
    name: "Marji",
    en: "Application Portfolio",
    ar: "محفظة التطبيقات",
  },
  radar: { name: "Marsadi", en: "Technology Radar", ar: "رادار التقنيات" },
  platform: {
    name: "Nouri",
    en: "Enterprise Architecture",
    ar: "البنية المؤسسية",
  },
  innovation: {
    name: "Mulhimi",
    en: "Innovation Management",
    ar: "إدارة الابتكار",
  },
  itfm: {
    name: "Mizani",
    en: "IT Financial Management",
    ar: "الإدارة المالية للتقنية",
  },
};

const moduleIcons: Record<string, LucideIcon> = {
  archone: Boxes,
  landscape: Network,
  radar: Radar,
  platform: Layers3,
  innovation: Lightbulb,
  itfm: ChartNoAxesCombined,
};

function x0Edge(x: number, bus: number, edge: number): number {
  return x + (x < bus ? edge : -edge);
}

function useMobile(): boolean {
  // The stage mounts client-side only, so read the query up front instead of flipping layouts after mount.
  const [mobile, setMobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 639px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return mobile;
}

/** Lets long joke filenames wrap after "_", "." or "\\" instead of mid-word. */
function Breakable({ text }: { text: string }) {
  const parts = text.split(/(?<=[_.\\ ])/);
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 ? <wbr /> : null}
        </span>
      ))}
    </>
  );
}

function FileIcon({ kind }: { kind: ReturnType<typeof legacyKind> }) {
  const color = {
    sheet: "#3c7a3c",
    doc: "#3a5aa0",
    diagram: "#6b4fa0",
    mail: "#a07a2a",
    folder: "#b39a4a",
  }[kind];
  return (
    <svg viewBox="0 0 24 28" className="ld-file-icon" aria-hidden="true">
      {kind === "folder" ? (
        <path
          d="M1 7h8l2 3h12v16H1z"
          fill="#d8c67a"
          stroke="#4a4536"
          strokeWidth="1.5"
        />
      ) : (
        <>
          <path
            d="M2 1h14l6 6v20H2z"
            fill="#f2efe6"
            stroke="#4a4536"
            strokeWidth="1.5"
          />
          <path d="M16 1v6h6" fill="none" stroke="#4a4536" strokeWidth="1.5" />
          <rect x="5" y="14" width="14" height="8" fill={color} />
        </>
      )}
    </svg>
  );
}

function CardBody({ product }: { product: Product }) {
  const { t, dir } = useLanguage();
  const actor = robots[product.id];
  const rotateLabel = actor?.name === "Muhaki"
    ? (dir === "rtl" ? "اسحب لتدوير المجسم" : "Drag to rotate the model")
    : dir === "rtl" ? "اسحب لتدوير المجسم أو استخدم السهمين" : "Drag to rotate or use the arrow keys";
  const facts = useInspectorFacts(product);
  return (
    <div className="ld-card-body">
      {actor ? <div className="ld-studio">
        {actor.name === "Muhaki" ? createElement("mh-twin", {
          className: "ld-model", rotate: "", role: "group", "aria-label": actor.name + " · " + rotateLabel,
        }, <img src="/family/Muhaki.webp" alt="" draggable={false} />) : <Companion className="ld-model" character={actor.name} rotateLabel={actor.name+" · "+rotateLabel}>
          <img src={`/family/${actor.name}.webp`} alt="" draggable={false} />
        </Companion>}
        <small>{rotateLabel}</small>
      </div> : <img src={product.image} alt={product.imageAlt} className="ld-card-img" />}
      <strong className="ld-card-name" dir="ltr">
        {product.name}
      </strong>
      <p
        className="ld-card-status"
        data-soon={facts.available ? undefined : ""}
      >
        <i aria-hidden="true" />
        {facts.status}
        {facts.launch ? ` · ${facts.launch}` : ""}
        {facts.countdown ? ` · ${facts.countdown}` : ""}
      </p>
      <p className="ld-card-desc">{product.description}</p>
      {facts.features.length ? (
        <ul className="ld-card-features">
          {facts.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : null}
      <p className="ld-card-before">
        {fill(t("ldBefore"), "")}
        <s dir="ltr">{legacyFileName(product)}</s>
      </p>
      <InspectorActions
        product={product}
        className="ld-card-actions"
        details={t("details")}
        openTool={`${t("inspectorOpenTool")} ↗`}
      />
    </div>
  );
}

export default function LegacyDigitalStage({ products, settings, individual = false }: StageProps & { individual?: boolean }) {
  const { t, dir } = useLanguage();
  const rtl = dir === "rtl";
  const root = useRef<HTMLDivElement>(null);
  const motion = useStageMotion(root);
  const mobile = useMobile();
  const vertical = mobile;
  const cfg=individual?undefined:settings.designTheme?.experience
  const off=cfg?.off??[]
  const list = products.slice(0, 12);
  const items = useMemo(
    () => l2dLayout(list.length, vertical).map(it => rtl && !vertical ? { ...it, u: 1 - it.u } : it),
    [list.length, vertical, rtl],
  );
  const inspector = useProductInspector();
  const product = individual ? list[0] : undefined;
  const story = product && storyFor(product.id);
  const demoKey = story ? DEMO_KEY + "-" + story.name : DEMO_KEY;
  const [size, setSize] = useState({ w: 1200, h: 760 });
  const [p, setP] = useState(REST);
  const [out, setOut] = useState(0);
  const [converting, setConverting] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const demo = useRef<number | null>(null);
  const gripTrack = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; offset: number } | null>(null);
  // Once the visitor moves the handle, scrolling never drifts it again.
  const userMoved = useRef(false);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // Measure before the first paint so items are never drawn at the 1200px default.
    setSize({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(
      ([e]) =>
        e && setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [active, setActive] = useState<string | null>(null);
  const [cardHeight, setCardHeight] = useState(120);
  useLayoutEffect(() => {
    const card = root.current?.querySelector<HTMLElement>(".ld-module");
    if (!card) return;
    const observer = new ResizeObserver(() => setCardHeight(card.offsetHeight));
    observer.observe(card);
    return () => observer.disconnect();
  }, [story, list.length]);

  // Auto-demo once per session.
  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(demoKey) === "1";
    } catch {
      /* storage blocked */
    }
    if (seen || !motion.animate) return setP(REST);
    // Mark the demo as seen only once it has played, so a remount mid-demo replays it.
    const markSeen = () => {
      try {
        window.sessionStorage.setItem(demoKey, "1");
      } catch {
        /* storage blocked */
      }
    };
    setP(1);
    const t0 = performance.now() + 500;
    const ease = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    const step = (now: number) => {
      const e = now - t0;
      if (e < 0) setP(1);
      else if (e < 1600) setP(1 - ease(e / 1600) * 0.96);
      else if (e < 2400) setP(0.04 + ease((e - 1600) / 800) * (REST - 0.04));
      else {
        markSeen();
        return setP(REST);
      }
      demo.current = requestAnimationFrame(step);
    };
    demo.current = requestAnimationFrame(step);
    return () => {
      if (demo.current) cancelAnimationFrame(demo.current);
    };
  }, [motion.animate, demoKey]);
  const stopDemo = () => {
    if (demo.current) {
      try {
        window.sessionStorage.setItem(demoKey, "1");
      } catch {
        /* storage blocked */
      }
    }
    if (demo.current) cancelAnimationFrame(demo.current);
    demo.current = null;
  };

  // Scroll bonus: drift toward fully digital as the stage leaves the viewport.
  useEffect(() => {
    if (!motion.animate) return setOut(0);
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (userMoved.current) return;
        const r = root.current?.getBoundingClientRect();
        if (!r) return;
        setOut(
          Math.max(
            0,
            Math.min(1, (-r.top - r.height * 0.25) / (r.height * 0.55)),
          ),
        );
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [motion.animate]);

  const h = p * (1 - out); // effective handle position from reading start
  const value = Math.round((1 - h) * 100);
  const W = size.w;
  const H = size.h;
  const toXY = (u: number, c: number): Pt =>
    vertical ? [c * W, u * H] : [(rtl ? 1 - u : u) * W, c * H];
  const hub = toXY(hubU(vertical), 0.5);
  const hubWidth = vertical ? Math.min(W * .57, H * .45, 246) : Math.min(W * .285, H * .49, 360);
  const busPos = vertical ? W / 2 : H * 0.5;

  const cables = items.map((it, i) => {
    const [x, y0] = toXY(it.u, it.c);
    const r = tangle(i + 1);
    // Start at the card edge facing the bus so links never cross the card face.
    const edge = vertical ? (mobile ? 76 : 90) : 34;
    const y = vertical ? y0 : y0 + (y0 < busPos ? edge : -edge);
    const xs = vertical ? x0Edge(x, busPos, edge) : x;
    const span = vertical ? W : H;
    let messy: Pt[];
    const straight = infinityLink([x, y0 + Math.sign(hub[1]-y0) * cardHeight/2], hub, hubWidth, vertical);
    if (vertical) {
      const bx = busPos;
      messy = [
        [xs, y],
        [xs + r[0]! * span * 0.6, y + r[1]! * 140],
        [xs + r[2]! * span * 0.7, y + r[3]! * 160],
        [bx + r[4]! * 70, y + 40 + r[5]! * 60],
      ];
    } else {
      const by = busPos;
      messy = [
        [x, y],
        [x + r[0]! * 260, y + r[1]! * span * 0.5],
        [x + r[2]! * 300, y + r[3]! * span * 0.6],
        [x + r[4]! * 140, by + 30 + r[5]! * 50],
      ];
    }
    const m = morphAt(it.u, h);
    return {
      d: m===1 && cfg?.wire==="direct"? "M"+straight[0]!.join(",")+" L"+straight[3]!.join(","):
         m===1 && cfg?.wire==="circuit"? "M"+straight.map(pt=>pt.join(",")).join(" L"):cubicPath(lerpPoints(messy, straight, m)),
      m,
      end: straight[3]!,
    };
  });

  const startDrag = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    stopDemo();
    if(familyBoard){family.stop();countHome("drag",true)}
    const grip = e.currentTarget.getBoundingClientRect();
    const offset = vertical
      ? e.clientY - (grip.top + grip.height / 2)
      : e.clientX - (grip.left + grip.width / 2);
    drag.current = { pointerId: e.pointerId, offset };
    e.currentTarget.setPointerCapture(e.pointerId);
    userMoved.current = true;
    setP(h);
    setOut(0);
  };
  const moveDrag = (e: RPointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    const track = gripTrack.current?.getBoundingClientRect();
    if (!active || e.pointerId !== active.pointerId || !track) return;
    const length = vertical ? track.height : track.width;
    if (!length) return;
    const distance = vertical ? e.clientY - track.top : e.clientX - track.left;
    const physical = Math.max(
      0,
      Math.min(1, (distance - active.offset) / length),
    );
    setP(vertical || !rtl ? physical : 1 - physical);
  };
  const endDrag = (e: RPointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === e.pointerId) {
      if(familyBoard&&value===100)countHome("transformed",true)
      drag.current = null;
    }
  };
  const moveHandle = (next: number) => {
    stopDemo();
    userMoved.current = true;
    setOut(0);
    setP(1 - next / 100);
  };
  const onKey = (e: KeyboardEvent) => {
    const next = sliderKey(value, e.key, { rtl, vertical });
    if (next === null) return;
    e.preventDefault();
    if(familyBoard){family.stop();countHome("drag",true);if(next===100)countHome("transformed",true)}
    moveHandle(next);
  };

  const openFrom = (product: Product, el: HTMLElement, legacy: boolean) => {
    if(familyBoard&&robots[product.id]){savePrefs({last:robots[product.id]!.name as Robot});countHome("view_"+robots[product.id]!.name)}
    if (inspector.openId === product.id) return inspector.close();
    if (!legacy || !motion.animate) return inspector.open(product.id, el);
    setConverting({ from: legacyFileName(product), to: product.name });
    window.setTimeout(() => {
      setConverting(null);
      inspector.open(product.id, el);
    }, 800);
  };

  const clipLegacy = vertical
    ? `inset(0 0 ${(1 - h) * 100}% 0)`
    : rtl
      ? `inset(0 0 0 ${(1 - h) * 100}%)`
      : `inset(0 ${(1 - h) * 100}% 0 0)`;
  const clipDigital = vertical
    ? `inset(${h * 100}% 0 0 0)`
    : rtl
      ? `inset(0 ${h * 100}% 0 0)`
      : `inset(0 0 0 ${h * 100}%)`;
  const handlePosition = `${(vertical || !rtl ? h : 1 - h) * 100}%`;
  const openProduct = list.find((x) => x.id === inspector.openId) ?? null;
  const familyBoard = !individual && list.length === 8 && list.every(x => robots[x.id]);
  const family = useFamily(list.map(x=>({id:x.id,name:robots[x.id]?.name ?? x.name,soon:!!x.comingSoon})),
    rtl,familyBoard,motion.running && !openProduct,h===0,()=>moveHandle(100),id=>{
      const source=root.current?.querySelector<HTMLElement>('.ld-module[data-robot="'+robots[id]?.name+'"]');
      const picked=list.find(x=>x.id===id)
      if(source&&picked)openFrom(picked,source,false);
    },motion.animate && settings.designTheme?.familyEffects!==false,cfg,settings.designTheme?.theme==="legacy-to-digital");
  const guidedId=family.highlight&&list.find(x=>robots[x.id]?.name===family.highlight?.name)?.id
  const focusId = family.current?.id ?? (family.busy ? null : guidedId??active??null);
  const related = useCallback((id:string)=>family.related(robots[id]?.name,focusId ? robots[focusId]?.name : undefined),[family.related,focusId]);
  const effects=familyBoard && !family.light && settings.designTheme?.familyEffects!==false && motion.running && !openProduct;
  const speed = settings.designTheme?.familySpeed ?? 100;
  useEffect(()=>{
    if(!familyBoard)return;
    const node=root.current;
    if(!node)return;
    if(!focusId && !family.busy)return;
    const linked=Array.from(document.querySelectorAll<HTMLElement>(".s-home .nx-product-card")).filter(card=>{
      const id=card.id.slice(8);
      return id===focusId || related(id);
    });
    for(const card of linked)card.setAttribute("data-match","");
    return ()=>{for(const card of linked)card.removeAttribute("data-match")};
  },[familyBoard,focusId,related,family.busy]);
  // Legacy office anchors: desktop icons hug the reading-start edge, the CRT sits just after them.
  const crtW = Math.min(236, Math.max(170, 0.165 * W));
  const deskU = Math.max(0.046, 60 / W);
  const crtU = Math.max(0.18, (120 + crtW / 2 + 8) / W);
  const pos = (u: number, c: number): CSSProperties => {
    const [x, y] = toXY(u, c);
    return { left: x, top: y };
  };

  return (
    <div
      ref={root}
      data-living={familyBoard || undefined}
      data-cinema={effects&&!off.includes("cinema")||undefined}
      data-depth={effects&&!off.includes("depth")||undefined}
      data-hub={effects&&!off.includes("hub")||undefined}
      data-quality={effects&&!off.includes("quality")||undefined}
      data-effects={effects || undefined}
      data-full={familyBoard && h===0 || undefined}
      data-guided={family.busy || !!family.highlight?.links || undefined}
      style={familyBoard?{"--lv-time":100/speed+"s","--lv-power":motion.scale,"--glow":(cfg?.glow??65)/100} as CSSProperties:undefined}
      onPointerMove={effects ? e=>{
        if(e.pointerType!=="mouse"||drag.current)return;
        const box=e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--yaw",((e.clientX-box.left)/box.width-.5)*12+"deg")
        e.currentTarget.style.setProperty("--lv-x",((e.clientX-box.left)/box.width-.5)*14+"px");
        e.currentTarget.style.setProperty("--lv-y",((e.clientY-box.top)/box.height-.5)*10+"px");
      }:undefined}
      data-story={story?.name}
      data-family-size={individual ? undefined : list.length}
      className="ld-stage"
      data-vertical={vertical ? "" : undefined}
      data-still={!motion.running || !!openProduct || undefined}
      data-static={motion.animate ? undefined : ""}
    >
      {story && product ? (
        <ProductScene story={story} product={product}
          clipLegacy={clipLegacy}
          clipDigital={clipDigital}
          position={h}
          vertical={vertical}
          running={motion.running && !openProduct}
          assistant={featureEnabled(settings.featureFlags, "assistant")}
        />
      ) : <>
      {/* Legacy world */}
      <div
        className="ld-layer ld-legacy"
        style={{ clipPath: clipLegacy }}
        aria-hidden={false}
      >
        <div className="ld-legacy-bg" />
        <svg className="ld-cables" width={W} height={H} aria-hidden="true">
          {cables.map((c, i) => (
            <path
              key={i}
              d={c.d}
              className="ld-cable-old"
              style={{ opacity: 1 - c.m }}
            />
          ))}
        </svg>
        <p className="ld-world-label ld-world-legacy" dir={dir}>
          {t("ldLegacy")}
        </p>
        {/* The 90s office is grouped near the reading start so it fills the legacy side at the default handle position. */}
        <div
          className="ld-crt"
          style={vertical ? pos(0.5, 0.5) : pos(crtU, 0.53)}
          aria-hidden="true"
        >
          <div className="ld-crt-bar">
            <span>E20E.EXE</span>
            <b>({t("ldNotResponding")})</b>
          </div>
          <div className="ld-crt-screen">
            <pre>
              {`C:\\EA> dir\n${list.length} FILE(S)\nC:\\EA> run e20e\n...`}
              <span className="ld-blink">█</span>
            </pre>
          </div>
          <div className="ld-crt-stand" />
          {!vertical ? (
            <span className="ld-sticky" dir={dir}>
              {t("ldSticky")}
            </span>
          ) : null}
        </div>
        {!vertical ? (
          <>
            <div
              className="ld-dialog"
              style={pos(crtU, 0.1)}
              aria-hidden="true"
            >
              <div className="ld-dialog-bar">
                <span dir="ltr">E20E.EXE</span>
                <i>×</i>
              </div>
              <p dir={dir}>
                <b>⚠</b> {t("ldNotResponding")}
              </p>
              <div className="ld-dialog-btns" dir={dir}>
                <span>{t("ldWait")}</span>
                <span>{t("ldEndTask")}</span>
              </div>
            </div>
            <div
              className="ld-desk"
              style={pos(deskU, 0.42)}
              aria-hidden="true"
            >
              {LEGACY_DESKTOP_FILES.map((name) => (
                <span key={name} className="ld-desk-icon">
                  <FileIcon kind={legacyKind(name)} />
                  <span dir="ltr">
                    <Breakable text={name} />
                  </span>
                </span>
              ))}
            </div>
            <svg
              className="ld-decor ld-silos"
              style={pos(0.34, 0.2)}
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              {[
                ["HR", 8],
                ["FIN", 46],
                ["OPS", 84],
              ].map(([label, x]) => (
                <g key={label as string}>
                  <path
                    d={`M${x} 14v62a14 5 0 0 0 28 0v-62`}
                    fill="#b8b2a3"
                    stroke="#4a4536"
                    strokeWidth="2"
                  />
                  <ellipse
                    cx={(x as number) + 14}
                    cy="14"
                    rx="14"
                    ry="5"
                    fill="#d6d0c2"
                    stroke="#4a4536"
                    strokeWidth="2"
                  />
                  <path
                    d={`M${x} 34a14 5 0 0 0 28 0M${x} 54a14 5 0 0 0 28 0`}
                    fill="none"
                    stroke="#6e695e"
                    strokeWidth="1.5"
                  />
                  <text
                    x={(x as number) + 14}
                    y="70"
                    textAnchor="middle"
                    className="ld-silo-text"
                  >
                    {label}
                  </text>
                </g>
              ))}
              <path
                className="ld-spaghetti"
                d="M22 80c-10 18 40 4 30 22s-30-6-18 14M60 82c18 20-34 10-20 26s38-2 28-14M98 80c-6 22-44 0-36 22s30 8 40-6M36 40c10-14 20 22 30 2s16 18 24 0"
              />
            </svg>
            <svg
              className="ld-decor ld-papers"
              style={pos(0.34, 0.895)}
              viewBox="0 0 80 64"
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                <rect
                  key={k}
                  x={6 + ((k * 3) % 7)}
                  y={54 - k * 7}
                  width="64"
                  height="8"
                  fill={k % 3 === 2 ? "#ffe9a8" : "#f2efe6"}
                  stroke="#4a4536"
                  strokeWidth="1.5"
                  transform={`rotate(${k % 2 ? 2.5 : -2} 40 ${54 - k * 7})`}
                />
              ))}
              <ellipse
                cx="62"
                cy="6"
                rx="9"
                ry="3"
                fill="none"
                stroke="#8a5a2b"
                strokeWidth="1.5"
                opacity="0.7"
              />
            </svg>
          </>
        ) : null}
        <svg
          className="ld-decor ld-cabinet"
          style={pos(vertical ? 0.14 : 0.035, vertical ? 0.1 : 0.86)}
          viewBox="0 0 60 90"
          aria-hidden="true"
        >
          <rect
            x="2"
            y="2"
            width="56"
            height="86"
            fill="#a39d8f"
            stroke="#4a4536"
            strokeWidth="3"
          />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <rect
                x="8"
                y={8 + k * 27}
                width="44"
                height="22"
                fill="#b8b2a3"
                stroke="#4a4536"
                strokeWidth="2"
              />
              <rect
                x="22"
                y={16 + k * 27}
                width="16"
                height="5"
                fill="#4a4536"
              />
            </g>
          ))}
          <path
            d="M44 8l10-6v6"
            fill="#f2efe6"
            stroke="#4a4536"
            strokeWidth="1.5"
          />
        </svg>
        <svg
          className="ld-decor ld-fax"
          style={pos(vertical ? 0.14 : 0.965, vertical ? 0.88 : 0.86)}
          viewBox="0 0 80 60"
          aria-hidden="true"
        >
          <path
            d="M20 4h40v20H20z"
            fill="#f2efe6"
            stroke="#4a4536"
            strokeWidth="2"
          />
          <path d="M26 10h28M26 16h20" stroke="#8e897d" strokeWidth="2" />
          <rect
            x="4"
            y="22"
            width="72"
            height="34"
            rx="4"
            fill="#b8b2a3"
            stroke="#4a4536"
            strokeWidth="3"
          />
          <rect
            x="12"
            y="30"
            width="24"
            height="10"
            fill="#39ff6a"
            opacity="0.6"
          />
          {[0, 1, 2].map((k) => (
            <rect
              key={k}
              x={46 + k * 9}
              y="32"
              width="6"
              height="6"
              fill="#4a4536"
            />
          ))}
        </svg>
        {!vertical ? (
          <svg
            className="ld-decor ld-floppies"
            style={pos(0.72, 0.9)}
            viewBox="0 0 90 40"
            aria-hidden="true"
          >
            {[0, 1, 2].map((k) => (
              <g
                key={k}
                transform={`translate(${k * 22} ${k % 2 ? 4 : 0}) rotate(${(k - 1) * 6} 20 20)`}
              >
                <rect
                  x="2"
                  y="4"
                  width="32"
                  height="32"
                  fill={["#3a5aa0", "#2f2f2f", "#a03a3a"][k]}
                  stroke="#1d1b16"
                  strokeWidth="1.5"
                />
                <rect x="9" y="4" width="18" height="10" fill="#c9c3b5" />
                <rect x="7" y="20" width="22" height="14" fill="#f2efe6" />
              </g>
            ))}
          </svg>
        ) : null}
        {list.map((product, i) => {
          const it = items[i];
          if (!it) return null;
          const name = legacyFileName(product);
          const m = morphAt(it.u, h);
          return (
            <button
              key={product.id}
              type="button"
              data-kind={legacyKind(name)}
              className="ld-item ld-file"
              style={{ ...pos(it.u, it.c), "--m": m } as CSSProperties}
              tabIndex={m > 0.5 ? -1 : 0}
              aria-label={`${name} → ${product.name}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => openFrom(product, e.currentTarget, true)}
            >
              <FileIcon kind={legacyKind(name)} />
              <span dir="ltr">
                <Breakable text={name} />
              </span>
            </button>
          );
        })}
      </div>

      {/* Digital world */}
      <div className="ld-layer ld-digital" style={{ clipPath: clipDigital }}>
        <div className="ld-digital-bg" />
        {effects&&<div aria-hidden="true" className="lv-dust"/>}
        <p className="ld-world-label ld-world-digital" dir={dir}>
          {t("ldDigital")}
        </p>
        <svg className="ld-cables infinity-paths" width={W} height={H} aria-hidden="true">
          {cables.map((c, i) => {
            const item = list[i]!;
            const selected = focusId === item.id;
            return <g key={item.id} data-link={item.id} data-related={familyBoard && related(item.id) || undefined} data-highlight={selected || undefined}
              style={{opacity: c.m * ((focusId || family.busy) && !selected && !(familyBoard && related(item.id)) ? .22 : 1), color: item.comingSoon ? "#f4ce79" : "#64f2cf"}}>
              <path d={c.d} strokeWidth="8" opacity=".08"/>
              <path d={c.d} strokeWidth={selected ? 2.8 : 1.6} opacity=".77" />
              <path d={c.d} className="infinity-pulse" pathLength="100" strokeWidth="3" strokeDasharray="6 94" style={{animationDelay: -i*.59+"s"}}/>
              {effects&&!off.includes("cinema")&&c.m>0&&c.m<1&&[0,.12,.24,.36].map((delay,j)=><rect key={j} width={6-j} height={6-j} fill={j%2?"#f5c45d":"#b0ffef"} stroke="none" style={{offsetPath:'path("'+c.d+'")',offsetDistance:Math.max(0,(c.m-delay)*100)+"%"}}/>)}
              <circle cx={c.end[0]} cy={c.end[1]} r={4} fill="#073c32" strokeWidth="2"/>
            </g>
          })}
        </svg>
        <svg
          className="ld-decor ld-db"
          style={pos(vertical ? 0.06 : 0.035, vertical ? 0.12 : 0.86)}
          viewBox="0 0 60 90"
          aria-hidden="true"
        >
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <ellipse
                cx="30"
                cy={14 + k * 26}
                rx="24"
                ry="8"
                fill="url(#ld-grad)"
                opacity={0.25 + k * 0.2}
              />
              <path
                d={`M6 ${14 + k * 26}v14a24 8 0 0 0 48 0v-14`}
                fill="var(--ld-substrate)"
                stroke="var(--ld-etched)"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </svg>
        <svg
          className="ld-decor ld-api"
          style={pos(vertical ? 0.06 : 0.965, vertical ? 0.88 : 0.86)}
          viewBox="0 0 80 60"
          aria-hidden="true"
        >
          <rect
            x="4"
            y="8"
            width="72"
            height="44"
            rx="6"
            fill="var(--ld-substrate)"
            stroke="var(--ld-etched)"
            strokeWidth="2"
          />
          <text x="40" y="36" textAnchor="middle" className="ld-api-text">
            API
          </text>
        </svg>
        {list.map((product, i) => {
          const it = items[i];
          if (!it) return null;
          const m = morphAt(it.u, h);
          const robot = robots[product.id];
          const specialty = robot && (dir === "rtl" ? robot.ar : robot.en);
          const Icon = moduleIcons[product.id] ?? CircuitBoard;
          const status = t(
            product.comingSoon ? "comingSoonBadge" : "inspectorAvailable",
          );
          const port = vertical
            ? it.c < 0.5
              ? "right"
              : "left"
            : it.c < 0.5
              ? "bottom"
              : "top";
          return (
            <button
              key={product.id}
              type="button"
              className="ld-item ld-module"
              onPointerEnter={() => {if(family.highlight&&!family.highlight.links)family.stop();setActive(product.id)}}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(product.id)}
              onBlur={() => setActive(null)}
              data-robot={robot?.name}
              data-lit={familyBoard && focusId===product.id || undefined}
              data-linked={familyBoard && related(product.id) || undefined}
              data-dim={familyBoard && (focusId || family.busy) && focusId!==product.id && !related(product.id) || undefined}
              data-frozen={cfg?.still?.includes(robot?.name as Robot)||undefined}
              data-reveal={m>0 && m<1 || undefined}
              data-soon={product.comingSoon ? "" : undefined}
              data-port={port}
              data-dense={list.length > 8 ? "" : undefined}
              dir={dir}
              style={
                {
                  ...pos(it.u, it.c),
                  "--m": m,
                  "--portrait-color": storyFor(product.id)?.color,
                  "--ld-module-column": `${84 / Math.ceil(list.length / 2)}cqw`,
                } as CSSProperties
              }
              tabIndex={m > 0.5 ? 0 : -1}
              aria-label={[
                robot?.name || product.name,
                product.label || specialty,
                status,
              ]
                .filter(Boolean)
                .join(" — ")}
              aria-haspopup="dialog"
              aria-expanded={inspector.openId === product.id}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {family.stop();openFrom(product, e.currentTarget, false)}}
            >
              {robot ? (
                <>
                  <span className="ld-portrait" aria-hidden="true">
                    {robot.name === "Muhaki" ? (
                      createElement(effects && !cfg?.still?.includes("Muhaki") && m>0 && focusId===product.id ? "mh-twin":"span",
                        {className:"ld-robot-frame"},
                        <img className="ld-robot-art" src="/family/Muhaki.webp" alt="" width={640} height={750} draggable={false} />)
                    ) : <Companion character={robot.name} className="ld-robot-frame" paused={cfg?.still?.includes(robot.name as Robot) || (familyBoard && !effects) || !motion.running || m === 0 || !!openProduct}>
                      <img className="ld-robot-art" src={`/family/${robot.name}.webp`} alt="" width={492} height={570} draggable={false} />
                    </Companion>}
                    {familyBoard && !off.includes("signals") && focusId===product.id && <Signal name={robot.name}/>}
                  </span>

                  <span className="ld-robot-copy">
                    {robot.name === "Muhaki" ? (
                      <span className="ld-name ld-muhaki-brand" dir="ltr">
                        <img alt="" src="/family/Muhaki.svg" />
                        <span>Muhaki<span>E20E.Tools</span></span>
                      </span>
                    ) : (
                      <img className="ld-name" alt={robot.name} src={`/family/${robot.name}.svg`} />
                    )}
                    <small>{specialty}</small>
                    <span className="ld-module-status">{product.comingSoon && <Clock3 size={12} aria-hidden="true"/>}{status}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="ld-module-head" aria-hidden="true">
                    <Icon
                      className="ld-module-glyph"
                      size={16}
                      strokeWidth={1.65}
                    />
                    <span className="ld-module-status">{status}</span>
                  </span>
                  <strong dir="auto">{product.name}</strong>
                  {product.label && <small dir="auto">{product.label}</small>}
                </>
              )}
            </button>
          );
        })}
      </div>

      <header
        className="ld-hub infinity-hub"
        dir={dir}
        style={{...pos(hubU(vertical), 0.5),width:hubWidth}}
        data-legacy={morphAt(hubU(vertical), h) < 0.5 || undefined}
      >
        <InfinityHub title={settings.displayTitle || "E20E.Tools"} />
        {familyBoard && family.controls}
      </header>
      {familyBoard && !openProduct && !family.highlight?.links && family.bar}
      {familyBoard&&!off.includes("messages")&&!openProduct&&<span className="dx-caption" dir={dir}>{(cfg?.captions??captions)[value===100?4:Math.floor(value/25)]?.[rtl?0:1]}</span>}
      {familyBoard && !vertical && focusId && !openProduct && !family.busy && !family.highlight?.links && robots[focusId] &&
        <Greeting name={robots[focusId]!.name} ar={rtl}/>}
      </>}

      <div
        className="ld-handle"
        style={{ "--ld-position": handlePosition } as CSSProperties}
      >
        <div className="ld-grip-track" ref={gripTrack}>
          <div
            className="ld-grip"
            role="slider"
            tabIndex={0}
            aria-label={t("ldSlider")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value}
            aria-valuetext={familyBoard&&!off.includes("messages")?`${value}% · ${(cfg?.captions??captions)[value===100?4:Math.floor(value/25)]?.[rtl?0:1]}`:`${value}%`}
            aria-orientation={vertical ? "vertical" : "horizontal"}
            onKeyDown={onKey}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
          >
            <span aria-hidden="true">{vertical ? "⇕" : "⟷"}</span>
          </div>
          <span className="ld-drag-label" dir={dir}>
            {t("ldDrag")}
          </span>
        </div>
      </div>
      <div className="ld-readout" dir={dir} data-above={familyBoard && vertical && value <= 12 || undefined}>
        <span aria-hidden="true">{t("ldProgress")}</span>
        <b dir="ltr" aria-hidden="true">{value}%</b>
        <i aria-hidden="true" style={{ "--v": value / 100 } as CSSProperties} />
        <div className="ld-view-buttons" role="group" aria-label={t("ldSlider")}>
          <button type="button" aria-pressed={h === 1} onClick={() => moveHandle(0)}>
            {dir === "rtl" ? "قبل" : "Before"}
          </button>
          <button type="button" aria-pressed={h === 0} onClick={() => moveHandle(100)}>
            {dir === "rtl" ? "بعد" : "After"}
          </button>
        </div>
      </div>

      {converting ? (
        <div className="ld-converting" role="status">
          <span>{t("ldConverting")}</span>
          <code dir="ltr">
            <s>{converting.from}</s> → <b>{converting.to}</b>
          </code>
        </div>
      ) : null}

      {openProduct ? (
        <InspectorPanel
          product={openProduct}
          className="ld-card"
          onClose={inspector.close}
          title={<span>{openProduct.label}</span>}
        >
          <CardBody product={openProduct} />
        </InspectorPanel>
      ) : null}
    </div>
  );
}
