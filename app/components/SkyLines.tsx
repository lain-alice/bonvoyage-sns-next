import type { CSSProperties } from "react";

const lines = [
  "m470 130 110-96",
  "m640 560 150-130",
  "m1010 420 120-104",
  "m300 600 70-60",
];

// 첫 화면의 하늘에 얹는 얇은 사선과 원 장식.
// 사선은 차례로 그어지고, 바깥 원은 아주 천천히 돈다.
export default function SkyLines() {
  return (
    <svg
      viewBox="0 0 1200 640"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="white"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      <g strokeWidth="1.5" opacity="0.75">
        {lines.map((d, index) => (
          <path
            key={d}
            d={d}
            pathLength={1}
            className="draw-path"
            style={{ "--delay": `${0.5 + index * 0.15}s` } as CSSProperties}
          />
        ))}
      </g>
      <g opacity="0.28">
        <circle cx="1060" cy="420" r="210" strokeWidth="2" />
        <circle
          cx="1060"
          cy="420"
          r="250"
          strokeWidth="16"
          strokeDasharray="330 90 160 60"
          className="origin-[1060px_420px] animate-[spin_180s_linear_infinite]"
        />
      </g>
    </svg>
  );
}
