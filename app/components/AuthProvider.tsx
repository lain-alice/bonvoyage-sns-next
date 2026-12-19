"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { fetchProfile, IProfile } from "@/lib/profile";

interface AuthState {
  user: User | null;
  // 내 프로필(닉네임, 프사). profiles 테이블에서 따로 불러오므로 user보다 늦게 채워질 수 있다.
  profile: IProfile | null;
  // 첫 세션 확인이 끝나기 전에는 true. 이때는 "로그인 안 됨"으로 판단하면 안 된다.
  loading: boolean;
  // 프로필을 수정한 뒤 호출해서 다시 불러온다.
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<IProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 구독하자마자 INITIAL_SESSION 이벤트로 현재 세션을 한 번 알려주고,
    // 이후 로그인/로그아웃/토큰 갱신 때마다 다시 호출된다.
    // (주의: 이 콜백 안에서 supabase 요청을 await하면 멈출 수 있어서 상태만 바꾼다.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // 컴포넌트가 사라지면 구독 해제
    return () => subscription.unsubscribe();
  }, []);

  // user 객체는 토큰이 갱신될 때마다 새로 만들어지므로, id가 바뀔 때만 프로필을 다시 불러온다.
  const userId = user?.id;

  // 로그인한 사용자가 바뀌면 프로필을 불러온다.
  useEffect(() => {
    if (!userId) return;

    let ignore = false; // 그사이 다른 계정으로 바뀌었다면 늦게 온 응답은 버린다.
    fetchProfile(userId)
      .then((data) => {
        if (!ignore) setProfile(data);
      })
      .catch(console.error);

    return () => {
      ignore = true;
    };
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    try {
      setProfile(await fetchProfile(userId));
    } catch (e) {
      console.error(e);
    }
  }, [userId]);

  return (
    <AuthContext.Provider
      // 로그아웃하거나 다른 계정으로 바꾸면 이전 사용자의 프로필을 보여주지 않는다.
      value={{
        user,
        profile: profile?.id === userId ? profile : null,
        loading,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
