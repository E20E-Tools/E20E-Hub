import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Database,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Monitor,
  Server,
} from "lucide-react";
import { Companion } from "@/components/Companion";
import { openAssistantWindow } from "@/lib/assistant-events";
import { useLanguage } from "@/lib/language";
import { cases } from "@/lib/product-cases";
import { morphAt } from "./model";
import "./mimari.css";

import type { Product } from "@/lib/catalog";
import type { FamilyStory } from "./family-stories";

type Props = {
  story: FamilyStory;
  product: Product;
  clipLegacy: string;
  clipDigital: string;
  position: number;
  vertical: boolean;
  running: boolean;
  assistant: boolean;
};

function Desk({ ar, story }: { ar: boolean; story: FamilyStory }) {
  return (
    <div className="ma-desk">
      <div className="ma-paper ma-sheet">
        <FileSpreadsheet size={36} />
        <bdi>{story.files[0]}</bdi>
        <div className="ma-cells" />
      </div>
      <div className="ma-paper ma-spec">
        <FileText size={36} />
        <bdi>{story.files[1]}</bdi>
        <div className="ma-rules" />
        <div className="ma-sketch">
          <Monitor />
          <span />
          <Server />
          <span />
          <Database />
        </div>
      </div>
      <div className="ma-note">{(ar ? story.ar : story.en).problem}</div>
    </div>
  );
}

function DependencyMap({
  ar,
  story,
  position,
  vertical,
}: {
  ar: boolean;
  story: FamilyStory;
  position: number;
  vertical: boolean;
}) {
  const labels = (ar ? story.ar : story.en).steps;
  return (
    <div
      className="ma-path"
      aria-label={ar ? "مثال توضيحي" : "Example workflow"}
    >
      {story.icons.map((Icon, i) => (
        <div
          className="ma-node"
          key={labels[i]}
          style={
            {
              "--power": morphAt(vertical ? 0.32 : 0.15 + i * 0.14, position),
            } as CSSProperties
          }
        >
          <Icon aria-hidden size={22} strokeWidth={1.6} />
          <span>{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

export function ProductScene({
  story,
  product,
  clipLegacy,
  clipDigital,
  position,
  vertical,
  running,
  assistant,
}: Props) {
  const { dir } = useLanguage();
  const ar = dir === "rtl";
  const copy = ar ? story.ar : story.en;
  const Mark = story.icons[1];
  const anchor = useRef<HTMLButtonElement>(null);
  const [inline, setInline] = useState(false);
  useEffect(() => {
    const button = anchor.current;
    if (!assistant || !button || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setInline(
          !!entry && entry.isIntersecting && entry.intersectionRatio >= 0.1,
        ),
      { threshold: [0, 0.1, 1] },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [assistant]);
  const ask = () =>
    openAssistantWindow(
      cases[product.id]?.follow[ar ? 0 : 1] ?? copy.title.join(" "),
    );
  return (
    <>
      {[false, true].map((digital) => (
        <div
          key={String(digital)}
          className={digital ? "ld-layer ma-after" : "ld-layer ma-before"}
          style={
            {
              clipPath: digital ? clipDigital : clipLegacy,
              "--character": story.color,
            } as CSSProperties
          }
          dir={dir}
          aria-hidden={digital ? position > 0.5 : position <= 0.5}
        >
          <div className="ma-wrap">
            <div className="ma-copy">
              <div className="ma-identity">
                <Mark size={21} aria-hidden />
                <bdi>
                  {digital ? story.name : ar ? "قبل التحوّل" : "Before"}
                </bdi>
              </div>
              <h2>
                {copy.title[0]}
                <br />
                <em>{copy.title[1]}</em>
              </h2>
              <p className="ma-context">
                <span style={{ visibility: digital ? "hidden" : "visible" }}>
                  {copy.before}
                </span>
                <span style={{ visibility: digital ? "visible" : "hidden" }}>
                  {copy.text}
                </span>
              </p>
              <DependencyMap
                story={story}
                ar={ar}
                position={position}
                vertical={vertical}
              />
            </div>
            <div className="ma-art" aria-hidden={!digital}>
              {digital ? (
                <>
                  <div className="ma-orbit" />
                  <div className="ma-floor" />
                  <Companion
                    className="ma-mimari"
                    character={story.name}
                    paused={!running || position >= 0.99}
                  >
                    <img
                      src={"/family/" + story.name + ".webp"}
                      alt=""
                      draggable={false}
                    />
                  </Companion>
                  {assistant && (
                    <button
                      className="ma-archi"
                      type="button"
                      ref={anchor}
                      id="mimari-assistant"
                      data-inline={inline || undefined}
                      onClick={ask}
                      aria-haspopup="dialog"
                      inert={position > 0.5}
                    >
                      <Companion
                        character="Archi"
                        className="ma-guide"
                        paused={!running || position >= 0.99}
                      >
                        <img
                          src="/family/Archi.webp"
                          alt=""
                          draggable={false}
                        />
                      </Companion>
                      <span>
                        <MessageCircle size={16} />
                        {ar ? "اسأل أرشي" : "Ask Archi"}
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <Desk ar={ar} story={story} />
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
