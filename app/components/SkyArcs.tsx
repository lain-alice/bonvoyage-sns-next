import type { CSSProperties } from "react";

const delay = (seconds: number) =>
  ({ "--delay": `${seconds}s` }) as CSSProperties;

// 하늘을 비스듬히 스치는 빗금. 끝으로 갈수록 투명해진다.
const streaks = [
  "m560 170 100-88",
  "m350 590 90-80",
  "m660 540 170-150",
  "m985 575 130-115",
];

// dash는 [조각, 빈칸, 조각, 빈칸]이고 합이 원둘레와 같다.
// 얇은 원 위에 두꺼운 조각을 겹쳐서, 두께가 계단처럼 바뀌는 원호를 만든다.
const rings = [
  { r: 170, width: 3, block: 18, dash: "150 210 90 665", seconds: 120 },
  { r: 250, width: 5, block: 30, dash: "260 420 140 829", seconds: 180 },
  { r: 315, width: 4, block: 22, dash: "190 310 400 1136", seconds: 260 },
];

const chevrons = [
  { x: 800, y: 500, scale: 1, seconds: 0 },
  { x: 930, y: 430, scale: 0.8, seconds: -3 },
  { x: 1010, y: 540, scale: 1.3, seconds: -5.5 },
  { x: 1130, y: 480, scale: 0.9, seconds: -1.5 },
];

const CENTER_X = 1130;
const CENTER_Y = 60;

// 로그인, 회원가입, 프로필의 하늘에 얹는 원호, 빗금, 위로 떠오르는 ∧ 장식
export default function SkyArcs() {
  return (
    <svg
      viewBox="0 0 1200 640"
      // 원호의 중심이 오른쪽 위라서, 화면 비율이 달라도 그쪽을 기준으로 맞춘다
      preserveAspectRatio="xMaxYMin slice"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id="streak" x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset="0.7" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {rings.map(({ r, width, block, dash, seconds }) => (
        // 겹친 부분만 진해지지 않도록 투명도는 묶음에 한 번만 준다
        <g
          key={r}
          stroke="white"
          opacity="0.26"
          className="animate-spin"
          style={{
            transformOrigin: `${CENTER_X}px ${CENTER_Y}px`,
            animationDuration: `${seconds}s`,
          }}
        >
          <circle cx={CENTER_X} cy={CENTER_Y} r={r} strokeWidth={width} />
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            // 조각이 얇은 선의 바깥쪽으로만 튀어나오게 한다
            r={r + (block - width) / 2}
            strokeWidth={block}
            strokeDasharray={dash}
          />
        </g>
      ))}

      {streaks.map((d, index) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          stroke="url(#streak)"
          strokeWidth="2"
          className="draw-path"
          style={delay(0.5 + index * 0.15)}
        />
      ))}

      {chevrons.map(({ x, y, scale, seconds }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <path
            d="m0 28 17-28 17 28H23l-6-11-6 11z"
            fill="white"
            className="chevron"
            style={delay(seconds)}
          />
        </g>
      ))}
    </svg>
  );
}
