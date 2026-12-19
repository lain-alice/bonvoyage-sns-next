"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Trash, Pencil, X } from "lucide-react";
import { deletePost, IPost } from "@/lib/posts";
import { DEFAULT_USERNAME } from "@/lib/profile";
import {
  formatDateParts,
  formatFullDateTime,
  formatRelativeTime,
} from "@/lib/time";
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
  const { monthDay, year } = formatDateParts(created_at);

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
    <article className="py-6 md:grid md:grid-cols-[5.5rem_1fr]">
      {/* 같은 날짜를 아래 <time>에서도 알려주므로 스크린 리더에는 숨긴다 */}
      <p
        className="mb-3 flex items-baseline gap-2 font-brand font-semibold md:block"
        aria-hidden
      >
        <span className="text-xl tracking-tight text-primary md:block md:text-2xl">
          {monthDay}
        </span>
        <span className="text-sm text-muted-foreground">{year}</span>
      </p>
      <div className="min-w-0 md:border-l md:pl-6">
        <div className="flex items-center gap-3">
          <Avatar src={profiles?.avatar_url} size={42} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-bold">
              {profiles?.username ?? DEFAULT_USERNAME}
            </h2>
            <time
              dateTime={created_at}
              title={formatFullDateTime(created_at)}
              className="block text-sm text-muted-foreground"
            >
              {formatRelativeTime(created_at)}
            </time>
          </div>
          {isMine ? (
            <div className="flex shrink-0 text-muted-foreground">
              <Button
                variant="ghost"
                size="icon"
                onClick={onEdit}
                aria-label={isEditing ? "수정 취소" : "게시글 수정"}
              >
                {isEditing ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Pencil className="h-5 w-5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:text-destructive"
                onClick={onDelete}
                aria-label="게시글 삭제"
              >
                <Trash className="h-5 w-5" />
              </Button>
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex flex-col gap-3">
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
              sizes="(min-width: 768px) 700px, 100vw"
              className="h-auto w-full rounded-md"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
