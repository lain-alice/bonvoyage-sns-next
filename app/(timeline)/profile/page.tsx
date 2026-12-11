"use client";

import { useState } from "react";
import Image from "next/image";
import { updateAvatar, updateUsername } from "@/lib/profile";
import { MAX_IMAGE_SIZE } from "@/lib/storage";
import { getUsername, useAuth } from "@/app/components/AuthProvider";
import usePosts from "@/app/hooks/usePosts";
import Post from "../components/Post";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CircleUserRound, Pencil, X, Check } from "lucide-react";

export default function Profile() {
  // AuthGuard 안에 있으므로 여기서는 항상 로그인된 상태
  const { user } = useAuth();
  const { posts } = usePosts(user?.id);

  const [name, setName] = useState("");
  const [nameEditing, setNameEditing] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;

  const onProfilePicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 파일을 다시 골라도 onChange가 호출되도록
    if (!file || uploading) return;

    if (file.size > MAX_IMAGE_SIZE) {
      alert("5MB 이하의 파일만 업로드 가능합니다.");
      return;
    }

    setUploading(true);
    try {
      await updateAvatar(user.id, file);
      // 화면 갱신은 AuthProvider가 USER_UPDATED 이벤트로 처리한다.
    } catch (err) {
      console.error(err);
      alert("프로필 사진 변경에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const startNameEdit = () => {
    setName(user.user_metadata?.username ?? "");
    setNameEditing(true);
  };

  const editName = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      await updateUsername(trimmed);
      setNameEditing(false);
    } catch (err) {
      console.error(err);
      alert("닉네임 변경에 실패했습니다.");
    }
  };

  return (
    <main className="flex w-full md:w-3/4 2xl:w-1/3 min-h-screen flex-col items-center justify-start px-4 py-12 md:py-24">
      <div className="flex flex-col min-h-60 justify-center items-center gap-3">
        <label htmlFor="profilePic">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt="profile picture"
              width="0"
              height="0"
              sizes="100vw"
              className={`w-24 h-24 rounded-full object-cover cursor-pointer ${
                uploading ? "opacity-50" : ""
              }`}
            />
          ) : (
            <CircleUserRound
              strokeWidth={1}
              className="w-24 h-24 text-gray-400 cursor-pointer"
            />
          )}
        </label>
        <input
          onChange={onProfilePicChange}
          id="profilePic"
          type="file"
          accept="image/*"
          className="hidden"
        />
        {/* label은 input 의미 알려주는 용도, onChange는 input에 줘야 함 */}
        <div className="flex">
          {nameEditing ? (
            <div className="flex gap-1">
              <Input
                value={name}
                placeholder="Edit Name"
                type="text"
                onChange={(e) => setName(e.target.value)}
              />
              <Button variant="outline" size="icon" onClick={editName}>
                <Check className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setNameEditing(false)}
              >
                <X className="w-4 h-4 text-red-700" />
              </Button>
            </div>
          ) : (
            <>
              <span className="pl-3 text-xl text-sky-800 font-bold">
                {getUsername(user)}
              </span>
              <Button variant="ghost" size="xsicon" onClick={startNameEdit}>
                <Pencil className="w-3 h-3 text-gray-500" />
              </Button>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2 w-full overflow-y-scroll">
        {posts.map((post) => (
          <Post key={post.id} {...post} />
        ))}
      </div>
    </main>
  );
}
