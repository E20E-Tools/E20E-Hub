import { createElement, useState, useEffect, type CSSProperties } from "react";
import type { FamilyStory } from "@/themes/legacy-to-digital/family-stories";

function Diagram({ name }: { name: string }) {
  switch (name) {
    case "Mimari":
      return (
        <>
          <path d="M30 69V32H83M30 69v37h53M120 32h20v74h-20" />
          {[32, 106].map((y) => (
            <g key={y}>
              <rect x="76" y={y - 14} width="46" height="28" rx="6" />
              <path d={`M86 ${y - 3}h23m-23 6h12`} />
            </g>
          ))}
          <path className="signal" d="M30 47 52 69 30 91 8 69Z" />
          <circle cx="140" cy="69" r="5" className="signal" />
        </>
      );
    case "Marji":
      return (
        <>
          <path d="M24 32 76 69 130 32M24 106 76 69 130 106M24 32v74m106-74v74" />
          {[
            [24, 32],
            [24, 106],
            [130, 32],
            [130, 106],
            [76, 69],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x},${y})`}>
              <rect
                className={i === 4 ? "signal" : ""}
                x="-15"
                y="-15"
                width="30"
                height="30"
                rx="7"
              />
              <path d="M-7 -4H7M-7 3h9" />
            </g>
          ))}
        </>
      );
    case "Marsadi":
      return (
        <>
          {[57, 39, 20].map((r) => (
            <circle key={r} cx="76" cy="69" r={r} />
          ))}
          <path d="M76 6v126M13 69h126" opacity=".4" />
          <path
            d="M76 69V12A57 57 0 0 1 125 40Z"
            fill="currentColor"
            fillOpacity=".28"
          />
          <path d="M76 69 126 39" />
          <circle className="signal" cx="112" cy="47" r="5" />
          <circle cx="53" cy="96" r="4" />
          <circle cx="63" cy="55" r="3" />
        </>
      );
    case "Nouri":
      return (
        <>
          {[91, 69, 47].map((y) => (
            <path key={y} d={`M12 ${y}l64 -31 64 31 -64 31Z`} />
          ))}
          <path className="signal" d="M54 47l22-11 22 11-22 11Z" />
        </>
      );
    case "Mizani":
      return (
        <>
          <path d="M10 117H144" />
          {[31, 55, 43, 73, 86].map((h, i) => (
            <rect
              x={16 + i * 26}
              y={117 - h}
              key={i}
              width="15"
              height={h}
              rx="4"
              className={i === 4 ? "signal" : ""}
            />
          ))}
          <path d="m18 67 28-24 26 12 25-34 24-6" />
          <circle cx="121" cy="15" r="4" className="signal" />
        </>
      );
    case "Mulhimi":
      return (
        <>
          <path d="M61 96C61 78 41 77 41 53a35 35 0 0 1 70 0c0 24-20 25-20 43Z" />
          <path d="M61 106h30m-25 10h20m-17 8h14M24 52H10m118 0h14M31 23l-9-9m99 9 9-9" />
          <path
            className="signal"
            d="M76 30 83 48 101 55 83 62 76 80 69 62 51 55 69 48Z"
          />
        </>
      );
    default:
      return (
        <>
          <path d="M76 45Q49 25 13 33v74q35-7 63 12 28-19 63-12V33Q103 25 76 45ZM76 45v74" />
          <path d="M27 52l33 6M27 68l33 6M27 84l22 4" />
          <circle className="signal" cx="107" cy="68" r="21" />
          <path d="m97 68 6 6 14-14" />
        </>
      );
  }
}

function TwinArt(){
  const [mounted,ready]=useState(false)
  useEffect(()=>{ready(true)},[])
  const still=<img src="/family/Muhaki.webp" alt="" loading="lazy" style={{width:"100%",left:0}}/>
  const style={display:"block",position:"absolute",inset:"2% 0 2% 43%",zIndex:2} as CSSProperties
  return mounted?createElement("mh-twin",{style},still):<div style={style}>{still}</div>
}
export function ProductArt({ story }: { story: FamilyStory }) {
  if(story.name==="Muhaki") return <div className="family-art" aria-hidden="true" style={{"--accent-art":story.color} as CSSProperties}>
    <div className="family-halo"/>
    <svg viewBox="0 0 152 138" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M10 113H142M34 113V47L58 32L82 47V113M82 78L105 64L128 78V113M58 32V113M34 47L58 61L82 47M82 78L105 91L128 78M105 91V113"/>
        <path className="signal" d="M7 42L40 12L87 25L133 6"/><circle cx="133" cy="6" r="4" className="signal"/>
      </svg>
      <TwinArt/>
  </div>
  return (
    <div
      className="family-art"
      aria-hidden="true"
      style={{ "--accent-art": story.color } as CSSProperties}
    >
      <div className="family-halo" />
      <svg
        viewBox="0 0 152 138"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Diagram name={story.name} />
      </svg>
      <img
        src={"/family/" + story.name + ".webp"}
        alt=""
        loading="lazy"
        decoding="async"
        width={240}
        height={276}
      />
    </div>
  );
}
