"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "./AuthProvider";
import useLogOut from "../hooks/useLogOut";

export default function HomeButton() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const logOut = useLogOut();

  // 세션 확인 중에는 버튼 자리만 잡아둬서 "로그인" 버튼이 잠깐 보였다 바뀌는 깜빡임을 막는다.
  if (loading) return <div className="h-10 w-[180px]" />;

  return (
    <div className="flex flex-row items-between justify-between w-[180px]">
      {user ? (
        <>
          <Button
            className="w-20 bg-sky-700"
            onClick={() => router.push("/main")}
          >
            메인
          </Button>
          <Button className="w-20" onClick={logOut}>
            로그아웃
          </Button>
        </>
      ) : (
        <>
          <Button
            className="w-20 bg-sky-700"
            onClick={() => router.push("/login")}
          >
            로그인
          </Button>
          <Button
            className="w-20 bg-white text-sky-700"
            onClick={() => router.push("/signup")}
          >
            회원가입
          </Button>
        </>
      )}
    </div>
  );
}
