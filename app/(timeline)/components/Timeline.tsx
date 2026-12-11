"use client";

import Post from "./Post";
import usePosts from "../../hooks/usePosts";

export default function Timeline() {
  const { posts, loading, error } = usePosts();

  if (loading) {
    return <p className="text-gray-500">게시글을 불러오는 중...</p>;
  }
  if (error) {
    return <p className="text-red-600">게시글을 불러오지 못했습니다.</p>;
  }
  if (posts.length === 0) {
    return (
      <p className="text-gray-500">
        아직 게시글이 없어요. 첫 여행 이야기를 들려주세요!
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full overflow-y-scroll">
      {posts.map((post) => (
        <Post key={post.id} {...post} />
      ))}
    </div>
  );
}
