import { supabase } from "./supabase";
import { uploadImage } from "./storage";

// 닉네임과 프로필 사진은 Supabase 사용자 정보(user_metadata)에 저장한다.
// 저장하면 AuthProvider가 USER_UPDATED 이벤트를 받아 화면이 자동으로 갱신된다.

export async function updateUsername(username: string) {
  const { error } = await supabase.auth.updateUser({ data: { username } });
  if (error) throw error;
}

export async function updateAvatar(userId: string, file: File) {
  const avatarUrl = await uploadImage("avatars", `${userId}/avatar`, file);
  const { error } = await supabase.auth.updateUser({
    data: { avatar_url: avatarUrl },
  });
  if (error) throw error;
}
