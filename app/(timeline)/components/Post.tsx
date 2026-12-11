"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Trash, Pencil, X } from "lucide-react";
import { deletePost, IPost } from "@/lib/posts";
import { useAuth } from "../../components/AuthProvider";
import EditPostForm from "./EditPostForm";

export default function Post({ id, username, photo, post, user_id }: IPost) {
  const { user } = useAuth();
  const isMine = user?.id === user_id;
  const [isEditing, setIsEditing] = useState(false);

  const onDelete = async () => {
    if (!isMine || !confirm("정말 포스팅을 삭제하시겠습니까?")) return;

    try {
      await deletePost({ id, userId: user_id, hasPhoto: !!photo });
      // 목록에서 사라지는 건 usePosts의 실시간 구독이 처리한다.
    } catch (e) {
      console.error(e);
      alert("게시글 삭제에 실패했습니다.");
    }
  };
  const onEdit = () => setIsEditing((prev) => !prev);

  return (
    <article className="flex gap-2 w-full min-h-28 bg-white rounded mb-3 p-3">
      <div className="max-w-24 flex flex-col">
        {/* <p className="w-16 md:w-24 bg-gray-200">프사</p> */}
      </div>
      <div className="w-full">
        <div className="flex justify-between">
          <div className="flex justify-center align-middle">
            <h3 className="text-lg font-semibold">{username}</h3>
            {/* <span className="text-sm text-gray-500">작성시간</span> */}
          </div>
          {isMine ? (
            <div>
              <Button variant="ghost" size="smicon" onClick={onDelete}>
                <Trash className="w-5 h-5 text-red-600" />
              </Button>
              <Button variant="ghost" size="smicon" onClick={onEdit}>
                {isEditing ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Pencil className="w-5 h-5" />
                )}
              </Button>
            </div>
          ) : null}
        </div>
        <div className="flex flex-col w-full">
          {isEditing ? (
            <EditPostForm
              id={id}
              userId={user_id}
              post={post}
              setIsEditing={setIsEditing}
            />
          ) : (
            <p className="text-wrap overflow-wrap-break-word">{post}</p>
            // 왜 글자가 칸 빠져나가지??
          )}
          {photo ? (
            <Image
              src={photo}
              alt="post image"
              width="0"
              height="0"
              sizes="100vw"
              className="w-full h-auto rounded-lg"
              priority
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
