"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "./AuthProvider";
import useLogOut from "../hooks/useLogOut";

// 하늘 배경 위에서만 쓰는 버튼 색
const solid =
  "bg-white text-primary hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-primary";
const outlined =
  "border-2 border-white bg-transparent text-white hover:bg-white/15 focus-visible:ring-white focus-visible:ring-offset-primary";

export default function HomeButton() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const logOut = useLogOut();

  // 세션 확인 중에는 버튼 자리만 잡아둬서 "로그인" 버튼이 잠깐 보였다 바뀌는 깜빡임을 막는다.
  if (loading) return <div className="h-11" />;

  return (
    <div className="flex gap-3">
      {user ? (
        <>
          <Button className={solid} onClick={() => router.push("/main")}>
            메인
          </Button>
          <Button className={outlined} onClick={logOut}>
            로그아웃
          </Button>
        </>
      ) : (
        <>
          <Button className={solid} onClick={() => router.push("/login")}>
            로그인
          </Button>
          <Button className={outlined} onClick={() => router.push("/signup")}>
            회원가입
          </Button>
        </>
      )}
    </div>
  );
}
