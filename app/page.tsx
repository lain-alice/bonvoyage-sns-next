import type { CSSProperties } from "react";
import HomeButton from "./components/HomeButton";
import SkyLines from "./components/SkyLines";

// 제목 → 구분선 → 소개 → 버튼 순서로 나타나게 하는 지연 시간
const delay = (seconds: number) =>
  ({ "--delay": `${seconds}s` }) as CSSProperties;

export default function Home() {
  return (
    <main className="sky flex min-h-screen flex-col px-7 md:px-20">
      <SkyLines />
      <div className="relative my-auto w-full max-w-[31rem] py-16 text-white">
        <h1 className="font-brand text-6xl font-bold leading-none tracking-tight md:text-8xl">
          <span className="title-mask" style={delay(0.2)}>
            <span>Bon</span>
          </span>{" "}
          <span className="title-mask" style={delay(0.32)}>
            <span>Voyage!</span>
          </span>
        </h1>
        <hr
          className="draw-rule mb-5 mt-7 border-t-2 border-white"
          style={delay(0.6)}
        />
        <p
          className="rise mb-8 break-keep font-semibold md:text-xl"
          style={delay(0.8)}
        >
          스쳐 지나는 여행의 순간을 모아
          <br />
          설렘을 되새기고 즐거움을 함께 나눠요
        </p>
        <div className="rise" style={delay(0.95)}>
          <HomeButton />
        </div>
      </div>
      <p className="relative pb-6 text-sm">Created by lain-alice. 2024</p>
    </main>
  );
}
