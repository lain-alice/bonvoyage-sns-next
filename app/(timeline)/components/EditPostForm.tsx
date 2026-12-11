"use client";

import { useId, useState } from "react";
import { updatePost, POST_MAX_LENGTH } from "@/lib/posts";
import useImageFile from "../../hooks/useImageFile";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ImageUp, ImagePlus } from "lucide-react";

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
  // 새 글 작성 폼과 id가 겹치지 않도록 고유 id 사용
  const fileInputId = useId();
  const [editPost, setEditPost] = useState(post);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { file, onFileChange } = useImageFile();

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditPost(e.target.value);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = editPost.trim();
    if (isSubmitting || text === "" || text.length > POST_MAX_LENGTH) return;

    setIsSubmitting(true);
    try {
      await updatePost({ id, userId, post: text, file });
      setIsEditing(false);
    } catch (e) {
      console.error(e);
      alert("게시글 수정에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="flex flex-col justify-items-center w-full gap-4"
      onSubmit={onSubmit}
    >
      <Textarea
        rows={5}
        maxLength={POST_MAX_LENGTH}
        onChange={handleChange}
        value={editPost}
        required
      />
      <div className="flex justify-between items-center">
        <label className="cursor-pointer" htmlFor={fileInputId}>
          {file ? <ImagePlus className="text-emerald-400" /> : <ImageUp />}
        </label>
        <input
          className="hidden"
          onChange={onFileChange}
          type="file"
          id={fileInputId}
          accept="image/*"
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Edit"}
        </Button>
      </div>
    </form>
  );
}
