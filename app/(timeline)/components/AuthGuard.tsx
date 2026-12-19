"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/AuthProvider";
import Spinner from "../../components/Spinner";

// 로그인하지 않은 사용자가 /main, /profile에 들어오면 첫 화면으로 보낸다.
// (로그아웃 후 이동하는 곳과 같게 맞춰서 두 이동이 충돌하지 않게 함)
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  if (loading || !user) return <Spinner />;

  return <>{children}</>;
}
