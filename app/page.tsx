import HomeButton from "./components/HomeButton";
import SkyLines from "./components/SkyLines";

export default function Home() {
  return (
    <main className="sky relative flex min-h-screen flex-col overflow-hidden px-7 md:px-20">
      <SkyLines />
      <div className="relative my-auto max-w-2xl py-16 text-white">
        <h1 className="font-brand text-6xl font-bold leading-none tracking-tighter md:text-8xl">
          Bon Voyage!
        </h1>
        <hr className="mb-5 mt-7 border-t-2 border-white" />
        <p className="mb-8 break-keep font-semibold md:text-xl">
          스쳐 지나는 여행의 순간을 모아
          <br />
          설렘을 되새기고 즐거움을 함께 나눠요
        </p>
        <HomeButton />
      </div>
      <p className="relative pb-6 text-sm">Created by lain-alice. 2024</p>
    </main>
  );
}
