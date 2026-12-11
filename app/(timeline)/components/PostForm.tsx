"use client";

import { createPost } from "@/lib/posts";
import { useAuth } from "../../components/AuthProvider";
import PostEditor from "./PostEditor";

export default function PostForm() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <PostEditor
      label="Post"
      placeholder="여행의 추억을 들려주세요."
      submitText="Post"
      resetOnSuccess
      className="mb-7"
      onSubmit={(post, file) => createPost({ userId: user.id, post, file })}
    />
  );
}
