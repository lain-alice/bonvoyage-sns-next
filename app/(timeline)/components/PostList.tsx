"use client";

import Post from "./Post";
import LoadMoreTrigger from "./LoadMoreTrigger";
import { isSameDay } from "@/lib/time";
import usePosts from "../../hooks/usePosts";

interface PostListProps {
  // 주면 그 사람의 글만 보여준다. (프로필 페이지)
  userId?: string;
  emptyText: string;
  // 날짜를 크게 쓰고 같은 날 글을 묶어서 보여준다. (프로필 페이지)
  groupByDay?: boolean;
}

// 메인 타임라인과 프로필 페이지에서 함께 쓰는 게시글 목록
export default function PostList({
  userId,
  emptyText,
  groupByDay = false,
}: PostListProps) {
  const { posts, loading, error, hasMore, loadMore } = usePosts(userId);

  if (loading) {
    return <p className="py-8 text-muted-foreground">게시글을 불러오는 중...</p>;
  }
  if (error && posts.length === 0) {
    return <p className="py-8 text-destructive">게시글을 불러오지 못했습니다.</p>;
  }
  if (posts.length === 0) {
    return <p className="py-8 text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div>
      {posts.map((post, index) => {
        const previous = posts[index - 1];

        return (
          <Post
            key={post.id}
            {...post}
            largeDate={groupByDay}
            showDate={
              !groupByDay ||
              !previous ||
              !isSameDay(previous.created_at, post.created_at)
            }
          />
        );
      })}
      {hasMore && <LoadMoreTrigger key={posts.length} onVisible={loadMore} />}
    </div>
  );
}
