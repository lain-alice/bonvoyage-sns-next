import { supabase } from "./supabase";
import { uploadImage } from "./storage";

// supabase/schema.sql의 profiles 테이블과 같은 모양
export interface IProfile {
  id: string;
  username: string;
  avatar_url: string | null;
}

export const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 20;
export const DEFAULT_USERNAME = "이름 없는 여행자";

// 프로필은 회원가입 때 DB 트리거가 자동으로 만든다. (schema.sql의 handle_new_user)
export async function fetchProfile(userId: string): Promise<IProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, avatar_url")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// 가입하기 전(로그인 전)에는 RLS 때문에 profiles를 읽을 수 없어서,
// 사용 가능 여부만 알려주는 DB 함수를 호출한다. (schema.sql의 is_username_available)
export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_username_available", {
    name: username,
  });
  if (error) throw error;
  return data;
}

// 닉네임 중복 금지 인덱스에 걸렸는지 확인한다. (23505: Postgres의 unique_violation)
export function isDuplicateError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

async function updateProfile(
  userId: string,
  changes: Partial<Omit<IProfile, "id">>
) {
  const { error } = await supabase
    .from("profiles")
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw error;
}

export function updateUsername(userId: string, username: string) {
  return updateProfile(userId, { username });
}

export async function updateAvatar(userId: string, file: File) {
  const avatarUrl = await uploadImage("avatars", `${userId}/avatar`, file);
  await updateProfile(userId, { avatar_url: avatarUrl });
}
