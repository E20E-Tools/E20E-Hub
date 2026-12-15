import icon from "@/assets/brand/Archy-icon.svg";
import type { Pt } from "./model";
import "./infinity.css";

const loop =
  "M150 59 C113 25 92 8 61 8 A51 51 0 0 0 61 110 C92 110 113 93 150 59 S208 8 239 8 A51 51 0 0 1 239 110 C208 110 187 93 150 59Z";

export function InfinityHub({ title }: { title: string }) {
  return (
    <svg
      className="infinity-art"
      viewBox="0 0 300 154"
      role="img"
      aria-label={title}
      direction="ltr"
    >
      <defs>
        <linearGradient id="infinity-metal" x2="1" y2=".3">
          <stop stopColor="#00bb97" />
          <stop offset=".26" stopColor="#99ffe4" />
          <stop offset=".46" stopColor="#fff1ae" />
          <stop offset=".62" stopColor="#e6b051" />
          <stop offset=".84" stopColor="#03b897" />
          <stop offset="1" stopColor="#64ebcc" />
        </linearGradient>
        <radialGradient id="infinity-core" cy=".18" r=".84">
          <stop stopColor="#156452" />
          <stop offset="1" stopColor="#012725" />
        </radialGradient>
      </defs>
      <g fill="none" stroke="url(#infinity-metal)">
        <path d={loop} strokeWidth="18" opacity=".12" />
        <path d={loop} strokeWidth="8" />
        <path
          d={loop}
          stroke="#fff"
          opacity=".48"
          strokeWidth="1.2"
          transform="translate(0 -2)"
        />
        <path
          className="infinity-light"
          d={loop}
          stroke="#fffacf"
          strokeWidth="3.4"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="5 45"
        />
        <circle
          cx="150"
          cy="59"
          r="47"
          fill="url(#infinity-core)"
          strokeWidth="2"
        />
        <circle cx="150" cy="59" r="42" opacity=".28" />
      </g>
      <image href={icon} x="110" y="19" width="80" height="80" />
      <rect
        x="69"
        y="114"
        width="162"
        height="37"
        rx="18.5"
        fill="#032f2c"
        stroke="url(#infinity-metal)"
      />
      <text
        x="150"
        y="140"
        textAnchor="middle"
        fill="#fffdf3"
        fontSize="22"
        fontWeight="700"
        fontFamily="Arial,sans-serif"
      >
        E20E<tspan fill="#ebc264">.</tspan>Tools
      </text>
    </svg>
  );
}

// Attach each curve to a point on the same ellipse rendered above.
export function infinityLink(
  [x, y]: Pt,
  [cx, cy]: Pt,
  width: number,
  vertical: boolean,
): Pt[] {
  const scale = width / 300;
  const side = Math.sign(x - cx);
  const top = y < cy;
  const outer = Math.abs(x - cx) > width * 0.6;
  // Keep the first row’s pulses in the gap between the two inner cards.
  const upperPair = vertical && top && cy - y > 160;
  const angle = vertical ? (upperPair ? 2.56 : 1.24) : outer ? 0.31 : 1.65;
  const ax = cx + side * (89 + 51 * Math.cos(angle)) * scale;
  const ay =
    cy + (side ? -18 + (top ? -1 : 1) * 51 * Math.sin(angle) : 74) * scale;
  if (upperPair) {
    const lane = cx + side * 4;
    return [
      [cx + side * Math.max(16, Math.abs(x - cx) - 100), y],
      [lane, y + 7],
      [lane, ay],
      [ax, ay],
    ];
  }
  return [
    [x, y],
    [x, ay + (y - ay) * 0.35],
    [ax + (x - ax) * 0.46, ay],
    [ax, ay],
  ];
}
