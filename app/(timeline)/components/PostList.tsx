"use client";

import Post from "./Post";
import LoadMoreTrigger from "./LoadMoreTrigger";
import usePosts from "../../hooks/usePosts";

interface PostListProps {
  // 주면 그 사람의 글만 보여준다. (프로필 페이지)
  userId?: string;
  emptyText: string;
}

// 메인 타임라인과 프로필 페이지에서 함께 쓰는 게시글 목록
export default function PostList({ userId, emptyText }: PostListProps) {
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
    <div className="divide-y">
      {posts.map((post) => (
        <Post key={post.id} {...post} />
      ))}
      {hasMore && <LoadMoreTrigger key={posts.length} onVisible={loadMore} />}
    </div>
  );
}
