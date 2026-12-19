"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/AuthProvider";
import Spinner from "../../components/Spinner";

// AuthGuard의 반대. 로그인한 사용자가 /login, /signup에 들어오면 /main으로 보낸다.
// 로그인/회원가입에 성공한 직후의 이동도 여기서 맡는다.
export default function GuestGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // push와 달리 replace는 기록을 남기지 않아서, 뒤로 가기로 로그인 화면에 돌아오지 않는다.
    if (!loading && user) router.replace("/main");
  }, [loading, user, router]);

  if (loading || user) return <Spinner />;

  return <>{children}</>;
}
