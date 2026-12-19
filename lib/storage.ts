import { supabase } from "./supabase";

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB (supabase/schema.sql의 버킷 제한과 같게 유지)

type Bucket = "posts" | "avatars";

// 이미지를 업로드하고 공개 URL을 돌려준다. 같은 경로에 있으면 덮어쓴다.
export async function uploadImage(bucket: Bucket, path: string, file: File) {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  // 같은 경로에 덮어쓰면 캐시 때문에 예전 이미지가 보일 수 있어서 버전 값을 붙인다.
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function removeImage(bucket: Bucket, path: string) {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
}
