// 하늘 배경 위에 얹는 얇은 사선과 곡선 장식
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
      <path
        d="m470 130 110-96M640 560l150-130M1010 420l120-104M300 600l70-60"
        strokeWidth="1.5"
        opacity="0.75"
      />
      <g opacity="0.28">
        <circle cx="1060" cy="420" r="210" strokeWidth="2" />
        <circle
          cx="1060"
          cy="420"
          r="250"
          strokeWidth="16"
          strokeDasharray="330 90 160 60"
        />
      </g>
    </svg>
  );
}
