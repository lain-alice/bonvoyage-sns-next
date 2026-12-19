"use client";

import { LogOut } from "lucide-react";
import useLogOut from "../../hooks/useLogOut";

// 메뉴의 다른 항목(링크)과 같은 모양이 되도록 스타일은 Nav에서 받는다.
export default function LogOutButton({ className }: { className?: string }) {
  const logOut = useLogOut();

  return (
    <button
      type="button"
      className={className}
      onClick={logOut}
      title="로그아웃"
    >
      <LogOut className="h-5 w-5" aria-hidden />
      <span className="sr-only md:not-sr-only">로그아웃</span>
    </button>
  );
}
