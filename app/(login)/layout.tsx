import Link from "next/link";
import PaperPlane from "../components/PaperPlane";
import SkyArcs from "../components/SkyArcs";
import GuestGuard from "./components/GuestGuard";

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GuestGuard>
      {/* 휴대폰: 위쪽 띠 / PC: 왼쪽 절반이 하늘 */}
      <div className="grid min-h-screen grid-rows-[7rem_1fr] md:grid-cols-2 md:grid-rows-1">
        <div className="sky-band md:before:bg-[position:82%_center]">
          <SkyArcs />
          <Link
            href="/"
            className="absolute bottom-4 left-6 rounded-sm font-brand text-xl font-bold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:bottom-10 md:left-10 md:text-3xl"
          >
            Bon Voyage!
          </Link>
          {/* 날아 들어오는 움직임과 떠 있는 움직임은 둘 다 transform이라 요소를 나눈다 */}
          <div className="plane-arrive absolute bottom-4 left-[46%] w-12 md:bottom-auto md:left-1/3 md:top-1/2 md:w-36 md:-translate-y-1/2">
            <PaperPlane className="plane-float w-full text-white" />
          </div>
        </div>
        {children}
      </div>
    </GuestGuard>
  );
}
