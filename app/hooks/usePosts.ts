import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fetchPosts, IPost } from "@/lib/posts";
import { useAuth } from "../components/AuthProvider";

// 게시글 목록을 불러오고, posts 테이블이 바뀌면(작성/수정/삭제) 다시 불러온다.
// userId를 주면 그 사람의 글만 보여준다. (프로필 페이지)
export default function usePosts(userId?: string) {
  const { user } = useAuth();
  const myId = user?.id;

  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    // RLS 때문에 로그인 전에는 빈 목록만 오므로 요청하지 않는다.
    if (!myId) return;

    let ignore = false; // 컴포넌트가 사라진 뒤 도착한 응답은 무시

    const load = async () => {
      try {
        const data = await fetchPosts(userId);
        if (ignore) return;
        setPosts(data);
        setError(false);
      } catch (e) {
        console.error(e);
        if (!ignore) setError(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();

    // Firebase의 onSnapshot에 해당. 채널 이름이 겹치면 개발 모드(StrictMode)에서
    // 이미 구독된 채널을 다시 쓰려다 에러가 나므로 매번 고유한 이름을 쓴다.
    const channel = supabase
      .channel(`posts-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        () => load()
      )
      .subscribe();

    return () => {
      ignore = true;
      supabase.removeChannel(channel);
    };
  }, [myId, userId]);

  return { posts, loading, error };
}
