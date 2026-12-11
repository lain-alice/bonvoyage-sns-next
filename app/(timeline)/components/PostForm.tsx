"use client";

import { useId, useState } from "react";
import { createPost, POST_MAX_LENGTH } from "@/lib/posts";
import { getUsername, useAuth } from "../../components/AuthProvider";
import useImageFile from "../../hooks/useImageFile";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ImageUp, ImagePlus } from "lucide-react";

export default function PostForm() {
  const { user } = useAuth();
  // 페이지에 이미지 input이 여러 개 있어도 label이 엉뚱한 input을 열지 않도록 고유 id 사용
  const fileInputId = useId();
  const [post, setPost] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { file, setFile, onFileChange } = useImageFile();

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPost(e.target.value);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = post.trim();
    if (!user || isSubmitting || text === "" || text.length > POST_MAX_LENGTH)
      return;

    setIsSubmitting(true); // 업로드 중 중복 제출 방지
    try {
      await createPost({
        userId: user.id,
        username: getUsername(user),
        post: text,
        file,
      });
      setPost("");
      setFile(null);
    } catch (e) {
      console.error(e);
      alert("게시글 작성에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="flex flex-col justify-items-center w-full gap-4 mb-7"
      onSubmit={onSubmit}
    >
      <Label className="text-xl font-medium" htmlFor="post">
        Post
      </Label>

      <Textarea
        rows={5}
        maxLength={POST_MAX_LENGTH}
        onChange={handleChange}
        value={post}
        id="post"
        placeholder="여행의 추억을 들려주세요."
        required
      />
      <div className="flex justify-between items-center">
        <label className="cursor-pointer" htmlFor={fileInputId}>
          {file ? <ImagePlus className="text-emerald-400" /> : <ImageUp />}
        </label>
        {/* htmlFor와 id 같다면 label 눌렀을 때 input 클릭됨 */}
        <input
          className="hidden"
          onChange={onFileChange}
          type="file"
          id={fileInputId}
          accept="image/*"
        />
        {/* 이 input은 스타일링하기 어려우니 숨기고 위의 label을 꾸민다 */}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Posting..." : "Post"}
        </Button>
      </div>
    </form>
  );
}
