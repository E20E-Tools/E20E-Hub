export function WarmGlassThumb() {
  return (
    <svg viewBox="0 0 320 180" className="theme-thumb-svg" aria-hidden="true">
      <defs>
        <radialGradient id="wg-t-a" cx="0.15" cy="0.1" r="0.7">
          <stop offset="0" stopColor="#FF8A4C" />
          <stop offset="1" stopColor="#FF8A4C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wg-t-b" cx="0.9" cy="0.2" r="0.6">
          <stop offset="0" stopColor="#C2416E" />
          <stop offset="1" stopColor="#C2416E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wg-t-c" cx="0.8" cy="1" r="0.6">
          <stop offset="0" stopColor="#5B347F" />
          <stop offset="1" stopColor="#5B347F" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill="#2A1410" />
      <rect width="320" height="180" fill="url(#wg-t-a)" />
      <rect width="320" height="180" fill="url(#wg-t-b)" />
      <rect width="320" height="180" fill="url(#wg-t-c)" />
      <circle cx="150" cy="95" r="38" fill="#FFB86B" opacity="0.55" />
      <g fill="#FFF4E8" fillOpacity="0.16" stroke="#FFFFFF" strokeOpacity="0.4">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={20 + i * 72} y="20" width="64" height="34" rx="8" />
        ))}
        <rect x="20" y="64" width="180" height="96" rx="10" />
        <rect x="208" y="64" width="92" height="96" rx="10" />
      </g>
      <circle
        cx="254"
        cy="112"
        r="24"
        fill="none"
        stroke="#FFB86B"
        strokeWidth="7"
        strokeDasharray="70 160"
      />
      <circle
        cx="254"
        cy="112"
        r="24"
        fill="none"
        stroke="#C9B2FF"
        strokeWidth="7"
        strokeDasharray="0 74 45 160"
      />
      <path
        d="M30 140 C60 120 80 130 110 110 S170 95 190 84"
        fill="none"
        stroke="#FFB86B"
        strokeWidth="3"
      />
    </svg>
  );
}
