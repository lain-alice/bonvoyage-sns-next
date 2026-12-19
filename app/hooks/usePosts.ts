import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fetchPosts, IPost, PAGE_SIZE } from "@/lib/posts";
import { useAuth } from "../components/AuthProvider";

// 게시글 목록을 불러오고, 글이나 프로필이 바뀌면 다시 불러온다.
// userId를 주면 그 사람의 글만 보여준다. (프로필 페이지)
//
// 무한 스크롤 방식: "몇 개까지 보여줄지(limit)"를 25개씩 늘려가며 처음부터 다시 불러온다.
// 페이지마다 따로 이어 붙이는 방식보다 단순하고, 실시간으로 글이 추가/삭제돼도
// 목록이 꼬이지 않는다. (대신 많이 스크롤할수록 한 번에 받는 양이 늘어난다.)
export default function usePosts(userId?: string) {
  const { user } = useAuth();
  const myId = user?.id;

  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState(true); // 첫 로딩
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [reloadKey, setReloadKey] = useState(0); // 실시간 변경이 오면 1씩 올려서 다시 불러온다
  const isFetching = useRef(false);

  // 목록 불러오기
  useEffect(() => {
    // RLS 때문에 로그인 전에는 빈 목록만 오므로 요청하지 않는다.
    if (!myId) return;

    let ignore = false; // 컴포넌트가 사라졌거나 더 새 요청이 시작된 뒤 도착한 응답은 무시
    isFetching.current = true;

    fetchPosts({ userId, limit })
      .then((data) => {
        if (ignore) return;
        setPosts(data);
        // 요청한 만큼 꽉 차게 왔으면 더 있을 수 있다.
        setHasMore(data.length === limit);
        setError(false);
      })
      .catch((e) => {
        console.error(e);
        if (!ignore) setError(true);
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
        isFetching.current = false;
      });

    return () => {
      ignore = true;
    };
  }, [myId, userId, limit, reloadKey]);

  // 실시간 구독 (Firebase의 onSnapshot에 해당)
  useEffect(() => {
    if (!myId) return;

    const reload = () => setReloadKey((key) => key + 1);

    // 채널 이름이 겹치면 개발 모드(StrictMode)에서 이미 구독된 채널을
    // 다시 쓰려다 에러가 나므로 매번 고유한 이름을 쓴다.
    const channel = supabase
      .channel(`posts-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        reload
      )
      // 닉네임/프사가 바뀌면 글에 표시되는 작성자 정보도 바뀐다.
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles" },
        reload
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [myId]);

  // 다음 페이지. 불러오는 중에 여러 번 호출돼도 한 페이지만 늘린다.
  const loadMore = useCallback(() => {
    if (isFetching.current || !hasMore) return;
    isFetching.current = true;
    setLimit((prev) => prev + PAGE_SIZE);
  }, [hasMore]);

  return { posts, loading, error, hasMore, loadMore };
}
