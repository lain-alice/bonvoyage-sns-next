"use client";

import { useState } from "react";
import {
  DEFAULT_USERNAME,
  updateAvatar,
  updateUsername,
  USERNAME_MAX_LENGTH,
} from "@/lib/profile";
import { MAX_IMAGE_SIZE } from "@/lib/storage";
import { useAuth } from "@/app/components/AuthProvider";
import Avatar from "@/app/components/Avatar";
import PostList from "../components/PostList";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pencil, X, Check } from "lucide-react";

export default function Profile() {
  // AuthGuard 안에 있으므로 여기서는 항상 로그인된 상태
  const { user, profile, refreshProfile } = useAuth();

  const [name, setName] = useState("");
  const [nameEditing, setNameEditing] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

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
      await refreshProfile();
    } catch (err) {
      console.error(err);
      alert("프로필 사진 변경에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const startNameEdit = () => {
    setName(profile?.username ?? "");
    setNameEditing(true);
  };

  const editName = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > USERNAME_MAX_LENGTH) return;

    try {
      await updateUsername(user.id, trimmed);
      await refreshProfile();
      setNameEditing(false);
    } catch (err) {
      console.error(err);
      alert("닉네임 변경에 실패했습니다.");
    }
  };

  return (
    <main className="flex w-full md:w-3/4 2xl:w-1/3 min-h-screen flex-col items-center justify-start px-4 py-12 md:py-24">
      <div className="flex flex-col min-h-60 justify-center items-center gap-3">
        <label
          htmlFor="profilePic"
          className={`cursor-pointer ${uploading ? "opacity-50" : ""}`}
          title="프로필 사진 변경"
        >
          <Avatar src={profile?.avatar_url} size={96} />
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
                maxLength={USERNAME_MAX_LENGTH}
                onChange={(e) => setName(e.target.value)}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={editName}
                aria-label="닉네임 저장"
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setNameEditing(false)}
                aria-label="닉네임 수정 취소"
              >
                <X className="w-4 h-4 text-red-700" />
              </Button>
            </div>
          ) : (
            <>
              <span className="pl-3 text-xl text-sky-800 font-bold">
                {profile?.username ?? DEFAULT_USERNAME}
              </span>
              <Button
                variant="ghost"
                size="xsicon"
                onClick={startNameEdit}
                aria-label="닉네임 수정"
              >
                <Pencil className="w-3 h-3 text-gray-500" />
              </Button>
            </>
          )}
        </div>
      </div>
      <PostList userId={user.id} emptyText="아직 작성한 게시글이 없어요." />
    </main>
  );
}
