"use client";

import { useState } from "react";
import { DEFAULT_USERNAME, updateAvatar, updateUsername } from "@/lib/profile";
import { MAX_IMAGE_SIZE } from "@/lib/storage";
import { useAuth } from "@/app/components/AuthProvider";
import Avatar from "@/app/components/Avatar";
import SkyArcs from "@/app/components/SkyArcs";
import PostList from "../components/PostList";
import ProfileNameForm from "../components/ProfileNameForm";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";

export default function Profile() {
  // AuthGuard 안에 있으므로 여기서는 항상 로그인된 상태
  const { user, profile, refreshProfile } = useAuth();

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

  const saveName = async (username: string) => {
    await updateUsername(user.id, username);
    await refreshProfile();
    setNameEditing(false);
  };

  return (
    <main>
      <div className="sky-band h-32 md:h-48">
        <SkyArcs />
      </div>
      <div className="max-w-5xl px-5 pb-12 md:px-12">
        <div className="relative -mt-12 flex items-end gap-5">
          <label
            htmlFor="profilePic"
            className={`shrink-0 cursor-pointer rounded-full border-4 border-background bg-background ${
              uploading ? "opacity-50" : ""
            }`}
            title="프로필 사진 변경"
          >
            <Avatar src={profile?.avatar_url} size={96} />
            <span className="sr-only">프로필 사진 변경</span>
          </label>
          {/* label은 input 의미 알려주는 용도, onChange는 input에 줘야 함 */}
          <input
            onChange={onProfilePicChange}
            id="profilePic"
            type="file"
            accept="image/*"
            className="hidden"
          />
          {nameEditing ? (
            <ProfileNameForm
              defaultValue={profile?.username ?? ""}
              onSave={saveName}
              onCancel={() => setNameEditing(false)}
            />
          ) : (
            <div className="flex min-w-0 items-center gap-1 pb-1">
              <h1 className="break-all text-2xl font-extrabold tracking-tight md:text-3xl">
                {profile?.username ?? DEFAULT_USERNAME}
              </h1>
              <Button
                variant="ghost"
                size="smicon"
                onClick={() => setNameEditing(true)}
                aria-label="닉네임 수정"
              >
                <Pencil className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          )}
        </div>
        <hr className="step-rule mt-6 text-primary" />
        <PostList
          userId={user.id}
          emptyText="아직 작성한 게시글이 없어요."
          groupByDay
        />
      </div>
    </main>
  );
}
