import SkyLines from "../components/SkyLines";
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
        <div className="sky-band relative overflow-hidden md:bg-[position:82%_center,center]">
          <SkyLines />
          <svg
            viewBox="0 -34 92 78"
            className="absolute left-1/4 top-1/2 w-14 -translate-y-1/2 md:left-1/3 md:w-36"
            aria-hidden
          >
            <path fill="#fff" d="m0 0 92-34-30 78-20-26-22 16 4-26z" />
            <path fill="#b9dcf3" d="M24 8 92-34 42 18 20 34z" />
          </svg>
        </div>
        {children}
      </div>
    </GuestGuard>
  );
}
