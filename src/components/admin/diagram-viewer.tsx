import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Download, Maximize, Minus, Plus, Scan, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminCopy } from "./ui";

export type DiagramDownload = { label: string; href: string; file: string };

export type DiagramViewerSource =
  | { kind: "image"; src: string; alt: string }
  /** Sanitised SVG markup (Mermaid, securityLevel "strict"). */
  | { kind: "svg"; svg: string; alt: string };

type View = { scale: number; x: number; y: number };

const MIN_SCALE = 0.05;
const MAX_SCALE = 8;
const STEP = 1.25;
const PAN_STEP = 80;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/**
 * Full-screen diagram viewer inside the admin console: fit to screen, zoom with the
 * wheel, the buttons, pinch or + / − / 0, and drag (or arrow keys) to pan. Replaces opening
 * the raw SVG in a new browser tab.
 */
export function DiagramViewer({
  open,
  onOpenChange,
  title,
  caption,
  source,
  downloads = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  caption?: string;
  source: DiagramViewerSource;
  downloads?: DiagramDownload[];
}) {
  const { t, number, dir } = useAdminCopy();
  const stageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  /** The first two active pointers (pinch), if there are two. */
  const pair = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? ([a, b] as const) : null;
  };
  const gesture = useRef<{ dist: number; scale: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  // The control that opened the viewer gets focus back when it closes (no Radix trigger).
  // Read while rendering the opening, before the dialog moves focus inside itself.
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== "undefined")
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  wasOpen.current = open;

  const fit = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || !natural) return;
    const pad = 32;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const scale = clamp(
      Math.min((sw - pad * 2) / natural.w, (sh - pad * 2) / natural.h, 2),
      MIN_SCALE,
      MAX_SCALE,
    );
    setView({
      scale,
      x: (sw - natural.w * scale) / 2,
      y: (sh - natural.h * scale) / 2,
    });
  }, [natural]);

  // Natural size of the diagram, measured once it is in the DOM. Keeps the same object
  // when the size is unchanged, so re-measuring never triggers another render.
  const setSize = useCallback((w: number, h: number) => {
    setNatural((prev) =>
      prev && prev.w === w && prev.h === h ? prev : { w, h },
    );
  }, []);
  const measure = useCallback(() => {
    const el = contentRef.current?.firstElementChild as
      HTMLImageElement | SVGSVGElement | null;
    if (!el) return;
    if (el instanceof HTMLImageElement) {
      if (el.naturalWidth > 0) setSize(el.naturalWidth, el.naturalHeight);
      return;
    }
    const w = Number.parseFloat(el.getAttribute("width") ?? "");
    const h = Number.parseFloat(el.getAttribute("height") ?? "");
    const box = el.viewBox?.baseVal;
    if (w > 0 && h > 0) setSize(w, h);
    else if (box && box.width > 0) setSize(box.width, box.height);
  }, [setSize]);
  // Stable callback refs: React calls them only on mount and unmount.
  const imageRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete) queueMicrotask(measure);
    },
    [measure],
  );
  const svgHostRef = useCallback(
    (el: HTMLDivElement | null) => {
      contentRef.current = el;
      if (el) queueMicrotask(measure);
    },
    [measure],
  );

  useEffect(() => {
    if (!open) setNatural(null);
  }, [open]);

  /** First view: whole diagram, except very tall or very wide ones, which open readable
   *  from their top or start edge (fit to width or height) so the wheel can scroll them. */
  const initialView = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || !natural) return;
    const pad = 32;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const tall = natural.h / natural.w > 2.5 && natural.h > sh;
    const wide = natural.w / natural.h > 6 && natural.w > sw;
    if (tall) {
      const scale = clamp((sw - pad * 2) / natural.w, MIN_SCALE, 1.5);
      setView({ scale, x: (sw - natural.w * scale) / 2, y: pad });
    } else if (wide) {
      const scale = clamp((sh - pad * 2) / natural.h, MIN_SCALE, 1);
      setView({ scale, x: pad, y: (sh - natural.h * scale) / 2 });
    } else fit();
  }, [natural, fit]);

  useLayoutEffect(() => {
    if (natural) initialView();
  }, [natural, initialView]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => fit();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open, fit]);

  /** Zoom by a factor around a point of the stage (defaults to its centre). */
  const zoomAt = useCallback((factor: number, px?: number, py?: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const cx = px ?? stage.clientWidth / 2;
    const cy = py ?? stage.clientHeight / 2;
    setView((v) => {
      const scale = clamp(v.scale * factor, MIN_SCALE, MAX_SCALE);
      const k = scale / v.scale;
      return { scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  }, []);

  const actualSize = () => {
    const stage = stageRef.current;
    if (!stage || !natural) return;
    setView({
      scale: 1,
      x: Math.max(16, (stage.clientWidth - natural.w) / 2),
      y: Math.max(16, (stage.clientHeight - natural.h) / 2),
    });
  };

  // Wheel scrolls (Shift for sideways); Ctrl/⌘ + wheel and trackpad pinch zoom. Attached
  // as a native non-passive listener so the browser does not scroll or zoom the page too.
  const onWheel = useRef<(e: WheelEvent) => void>(() => {});
  onWheel.current = (e: WheelEvent) => {
    e.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    if (e.ctrlKey || e.metaKey) {
      const rect = stage.getBoundingClientRect();
      zoomAt(
        Math.exp(-e.deltaY * 0.004),
        e.clientX - rect.left,
        e.clientY - rect.top,
      );
      return;
    }
    // Deltas may be in lines or pages; convert to pixels.
    const unit =
      e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1;
    const dx = (e.shiftKey ? e.deltaY : e.deltaX) * unit;
    const dy = (e.shiftKey ? 0 : e.deltaY) * unit;
    setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
  };
  const wheelListener = useCallback((e: WheelEvent) => onWheel.current(e), []);
  const stageCallbackRef = useCallback(
    (el: HTMLDivElement | null) => {
      stageRef.current?.removeEventListener("wheel", wheelListener);
      stageRef.current = el;
      el?.addEventListener("wheel", wheelListener, { passive: false });
    },
    [wheelListener],
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = pair();
    if (pointers.current.size === 2 && p) {
      const [a, b] = p;
      gesture.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        scale: view.scale,
      };
    }
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const p = pair();
    if (pointers.current.size === 2 && gesture.current && p) {
      const [a, b] = p;
      const rect = e.currentTarget.getBoundingClientRect();
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const target = clamp(
        (gesture.current.scale * dist) / gesture.current.dist,
        MIN_SCALE,
        MAX_SCALE,
      );
      zoomAt(
        target / view.scale,
        (a.x + b.x) / 2 - rect.left,
        (a.y + b.y) / 2 - rect.top,
      );
      return;
    }
    setView((v) => ({
      ...v,
      x: v.x + next.x - prev.x,
      y: v.y + next.y - prev.y,
    }));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const pan = (dx: number, dy: number) =>
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    switch (e.key) {
      case "+":
      case "=":
        zoomAt(STEP);
        break;
      case "-":
      case "_":
        zoomAt(1 / STEP);
        break;
      case "0":
        fit();
        break;
      case "1":
        actualSize();
        break;
      case "ArrowLeft":
        pan(PAN_STEP, 0);
        break;
      case "ArrowRight":
        pan(-PAN_STEP, 0);
        break;
      case "ArrowUp":
        pan(0, PAN_STEP);
        break;
      case "ArrowDown":
        pan(0, -PAN_STEP);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="arch-viewer-overlay" />
        <DialogPrimitive.Content
          className="arch-viewer ea-console-sheet"
          dir={dir}
          onKeyDown={onKeyDown}
          onCloseAutoFocus={(e) => {
            if (opener.current?.isConnected) {
              e.preventDefault();
              opener.current.focus();
            }
          }}
          aria-describedby="arch-viewer-hint"
        >
          <header className="arch-viewer-bar">
            <div className="arch-viewer-heading">
              <DialogPrimitive.Title className="arch-viewer-title">
                {title}
              </DialogPrimitive.Title>
              {caption && <p className="arch-viewer-caption">{caption}</p>}
            </div>
            <div
              className="arch-viewer-tools"
              role="toolbar"
              aria-label={title}
            >
              <div className="arch-viewer-zoom" dir="ltr">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => zoomAt(1 / STEP)}
                  aria-label={t("archViewerZoomOut")}
                  title={t("archViewerZoomOut")}
                >
                  <Minus className="size-4" aria-hidden="true" />
                </Button>
                <output
                  className="arch-viewer-level"
                  aria-label={t("archViewerZoomLevel")}
                  aria-live="polite"
                >
                  {number(Math.round(view.scale * 100))}%
                </output>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => zoomAt(STEP)}
                  aria-label={t("archViewerZoomIn")}
                  title={t("archViewerZoomIn")}
                >
                  <Plus className="size-4" aria-hidden="true" />
                </Button>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fit}
                title={t("archViewerFit")}
              >
                <Maximize className="size-4" aria-hidden="true" />
                <span className="arch-viewer-label">{t("archViewerFit")}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={actualSize}
                title={t("archViewerActual")}
              >
                <Scan className="size-4" aria-hidden="true" />
                <span className="arch-viewer-label">
                  {t("archViewerActual")}
                </span>
              </Button>
              {downloads.map((d) => (
                <Button key={d.file} asChild variant="outline" size="sm">
                  <a href={d.href} download={d.file}>
                    <Download className="size-4" aria-hidden="true" />
                    {t("archDownload")} <bdi dir="ltr">{d.label}</bdi>
                  </a>
                </Button>
              ))}
              <DialogPrimitive.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("archViewerClose")}
                  title={t("archViewerClose")}
                >
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </DialogPrimitive.Close>
            </div>
          </header>
          <div
            ref={stageCallbackRef}
            className="arch-viewer-stage"
            data-dragging={dragging || undefined}
            dir="ltr"
            tabIndex={0}
            role="group"
            aria-label={t("archViewerCanvas")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              zoomAt(2, e.clientX - rect.left, e.clientY - rect.top);
            }}
          >
            <div
              className="arch-viewer-content"
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
                visibility: natural ? "visible" : "hidden",
              }}
            >
              {source.kind === "image" ? (
                <div ref={contentRef}>
                  <img
                    src={source.src}
                    alt={source.alt}
                    draggable={false}
                    onLoad={measure}
                    ref={imageRef}
                  />
                </div>
              ) : (
                <div
                  ref={svgHostRef}
                  role="img"
                  aria-label={source.alt}
                  // Mermaid output rendered with securityLevel "strict" (sanitised SVG).
                  dangerouslySetInnerHTML={{ __html: source.svg }}
                />
              )}
            </div>
          </div>
          <p id="arch-viewer-hint" className="arch-viewer-hint">
            {t("archViewerHint")}
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
