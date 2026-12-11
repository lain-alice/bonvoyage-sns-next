"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

interface AuthState {
  user: User | null;
  // 첫 세션 확인이 끝나기 전에는 true. 이때는 "로그인 안 됨"으로 판단하면 안 된다.
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });

  useEffect(() => {
    // 구독하자마자 INITIAL_SESSION 이벤트로 현재 세션을 한 번 알려주고,
    // 이후 로그인/로그아웃/프로필 수정(USER_UPDATED) 때마다 다시 호출된다.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ user: session?.user ?? null, loading: false });
    });

    // 컴포넌트가 사라지면 구독 해제
    return () => subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// 회원가입 때 user_metadata에 저장한 닉네임
export const getUsername = (user: User | null) =>
  (user?.user_metadata?.username as string | undefined) || "이름 없는 여행자";
