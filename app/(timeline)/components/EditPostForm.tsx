"use client";

import { updatePost } from "@/lib/posts";
import PostEditor from "./PostEditor";

interface EditFormProps {
  id: string;
  userId: string;
  post: string;
  setIsEditing: (isEditing: boolean) => void;
}

export default function EditPostForm({
  id,
  userId,
  post,
  setIsEditing,
}: EditFormProps) {
  return (
    <PostEditor
      defaultValue={post}
      submitText="Edit"
      onSubmit={async (text, file) => {
        await updatePost({ id, userId, post: text, file });
        setIsEditing(false);
      }}
    />
  );
}
