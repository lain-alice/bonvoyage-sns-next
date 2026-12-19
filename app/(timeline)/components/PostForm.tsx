"use client";

import { createPost } from "@/lib/posts";
import { useAuth } from "../../components/AuthProvider";
import PostEditor from "./PostEditor";

export default function PostForm() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <PostEditor
      label="새 글"
      placeholder="여행의 추억을 들려주세요."
      submitText="올리기"
      resetOnSuccess
      className="border-b-2 border-primary py-5"
      onSubmit={(post, file) => createPost({ userId: user.id, post, file })}
    />
  );
}
