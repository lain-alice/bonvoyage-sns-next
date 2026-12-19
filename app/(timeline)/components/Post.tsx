"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Trash, Pencil, X } from "lucide-react";
import { deletePost, IPost } from "@/lib/posts";
import { DEFAULT_USERNAME } from "@/lib/profile";
import { formatFullDateTime, formatRelativeTime } from "@/lib/time";
import { useAuth } from "../../components/AuthProvider";
import Avatar from "../../components/Avatar";
import EditPostForm from "./EditPostForm";

export default function Post({
  id,
  user_id,
  post,
  photo,
  created_at,
  profiles,
}: IPost) {
  const { user } = useAuth();
  const isMine = user?.id === user_id;
  const [isEditing, setIsEditing] = useState(false);

  const onDelete = async () => {
    if (!isMine || !confirm("정말 포스팅을 삭제하시겠습니까?")) return;

    try {
      const { photoRemoved } = await deletePost({
        id,
        userId: user_id,
        hasPhoto: !!photo,
      });
      // 목록에서 사라지는 건 usePosts의 실시간 구독이 처리한다.
      if (!photoRemoved) {
        alert("게시글은 삭제했지만 사진 파일을 지우지 못했습니다.");
      }
    } catch (e) {
      console.error(e);
      alert("게시글 삭제에 실패했습니다.");
    }
  };
  const onEdit = () => setIsEditing((prev) => !prev);

  return (
    <article className="flex gap-3 w-full min-h-28 bg-white rounded mb-3 p-3">
      <Avatar src={profiles?.avatar_url} size={40} />
      <div className="w-full min-w-0">
        <div className="flex justify-between items-start">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="text-lg font-semibold">
              {profiles?.username ?? DEFAULT_USERNAME}
            </h3>
            <time
              dateTime={created_at}
              title={formatFullDateTime(created_at)}
              className="text-sm text-gray-500"
            >
              {formatRelativeTime(created_at)}
            </time>
          </div>
          {isMine ? (
            <div className="flex shrink-0">
              <Button
                variant="ghost"
                size="smicon"
                onClick={onDelete}
                aria-label="게시글 삭제"
              >
                <Trash className="w-5 h-5 text-red-600" />
              </Button>
              <Button
                variant="ghost"
                size="smicon"
                onClick={onEdit}
                aria-label={isEditing ? "수정 취소" : "게시글 수정"}
              >
                {isEditing ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Pencil className="w-5 h-5" />
                )}
              </Button>
            </div>
          ) : null}
        </div>
        <div className="flex flex-col w-full gap-2">
          {isEditing ? (
            <EditPostForm
              id={id}
              userId={user_id}
              post={post}
              setIsEditing={setIsEditing}
            />
          ) : (
            // 줄바꿈은 그대로 보여주고, 띄어쓰기 없는 긴 글자는 칸 안에서 강제로 줄바꿈
            <p className="whitespace-pre-wrap break-words">{post}</p>
          )}
          {photo ? (
            <Image
              src={photo}
              alt="게시글 이미지"
              width="0"
              height="0"
              sizes="(min-width: 768px) 600px, 100vw"
              className="w-full h-auto rounded-lg"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
