"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Home, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import LogOutButton from "./LogOutButton";

const links = [
  { href: "/", label: "첫 화면", Icon: ArrowLeft },
  { href: "/main", label: "타임라인", Icon: Home },
  { href: "/profile", label: "내 프로필", Icon: UserRound },
];

const itemClass =
  "flex h-14 w-full items-center justify-center gap-3 font-semibold text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:h-12 md:justify-start md:px-6";

// 휴대폰에서는 아래쪽에 아이콘만, PC에서는 왼쪽에 아이콘과 글자를 보여준다.
export default function Nav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 z-10 w-full border-t bg-background md:top-0 md:w-52 md:border-r md:border-t-0">
      <Link
        href="/main"
        className="hidden px-6 py-8 leading-none font-brand text-2xl font-bold tracking-tight text-primary md:block"
      >
        Bon Voyage!
      </Link>

      <ul className="flex divide-x md:flex-col md:divide-x-0 md:divide-y md:border-y">
        {links.map(({ href, label, Icon }) => {
          const isCurrent = pathname === href;

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                title={label}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  itemClass,
                  isCurrent &&
                    "bg-primary text-primary-foreground hover:bg-primary"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {/* 휴대폰에서는 안 보이지만 스크린 리더는 읽는다 */}
                <span className="sr-only md:not-sr-only">{label}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <LogOutButton className={itemClass} />
        </li>
      </ul>
    </nav>
  );
}
