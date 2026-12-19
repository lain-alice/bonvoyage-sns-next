import Link from "next/link";
import { Button } from "@/components/ui/button";
import LogOutButton from "./LogOutButton";
import { ArrowLeft, Home, UserRound } from "lucide-react";

const links = [
  { href: "/", label: "첫 화면", Icon: ArrowLeft },
  { href: "/main", label: "타임라인", Icon: Home },
  { href: "/profile", label: "내 프로필", Icon: UserRound },
];

export default function Nav() {
  return (
    <nav className="flex fixed bottom-0 md:top-0 w-full md:w-[12%] h-12 md:h-full md:flex-col justify-start items-center border-solid border-t-2 md:border-t-0 md:border-r-2 border-gray-200 bg-white px-1 md:pt-16 md:gap-5">
      <Link href="/main">
        <h1 className="hidden md:block lg:text-lg font-bold text-teal-500">
          Bon Voyage!
        </h1>
      </Link>

      <ul className="flex w-full flex-row md:flex-col justify-around md:justify-start items-center md:gap-5">
        {links.map(({ href, label, Icon }) => (
          <li key={href}>
            {/* <a> 안에 <button>을 넣으면 안 되므로(대화형 요소 중첩),
                asChild로 Button 스타일만 Link(<a>)에 입힌다. */}
            <Button asChild variant="ghost" size="icon">
              <Link href={href} aria-label={label} title={label}>
                <Icon />
              </Link>
            </Button>
          </li>
        ))}
        <li>
          <LogOutButton />
        </li>
      </ul>
    </nav>
  );
}
