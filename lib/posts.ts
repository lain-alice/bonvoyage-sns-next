import { supabase } from "./supabase";
import { removeImage, uploadImage } from "./storage";

// supabase/schema.sql의 posts 테이블과 같은 모양
export interface IPost {
  id: string;
  user_id: string;
  username: string;
  post: string;
  photo: string | null;
  created_at: string;
}

export const POST_MAX_LENGTH = 800;
const PAGE_SIZE = 25;

// 게시글 이미지 경로: posts 버킷의 {작성자 id}/{게시글 id}
const photoPath = (userId: string, postId: string) => `${userId}/${postId}`;

// 최신 글 목록. userId를 주면 그 사람의 글만 가져온다.
export async function fetchPosts(userId?: string): Promise<IPost[]> {
  let query = supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createPost({
  userId,
  username,
  post,
  file,
}: {
  userId: string;
  username: string;
  post: string;
  file: File | null;
}) {
  // id를 미리 만들어 두면 이미지 업로드 → 글 저장을 한 번의 insert로 끝낼 수 있다.
  const id = crypto.randomUUID();
  const path = photoPath(userId, id);
  const photo = file ? await uploadImage("posts", path, file) : null;

  const { error } = await supabase
    .from("posts")
    .insert({ id, user_id: userId, username, post, photo });

  if (error) {
    // 글 저장에 실패하면 먼저 올린 이미지가 고아 파일로 남지 않게 지운다.
    if (photo) await removeImage("posts", path).catch(() => {});
    throw error;
  }
}

export async function updatePost({
  id,
  userId,
  post,
  file,
}: {
  id: string;
  userId: string;
  post: string;
  file: File | null;
}) {
  const changes: { post: string; photo?: string } = { post };
  if (file) {
    // 같은 경로에 덮어쓰므로 예전 이미지를 따로 지울 필요가 없다.
    changes.photo = await uploadImage("posts", photoPath(userId, id), file);
  }

  const { error } = await supabase.from("posts").update(changes).eq("id", id);
  if (error) throw error;
}

export async function deletePost({
  id,
  userId,
  hasPhoto,
}: {
  id: string;
  userId: string;
  hasPhoto: boolean;
}) {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;

  if (hasPhoto) await removeImage("posts", photoPath(userId, id));
}
