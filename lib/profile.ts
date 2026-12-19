import { supabase } from "./supabase";
import { uploadImage } from "./storage";

// supabase/schema.sql의 profiles 테이블과 같은 모양
export interface IProfile {
  id: string;
  username: string;
  avatar_url: string | null;
}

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
