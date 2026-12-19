import { supabase } from "./supabase";
import { removeImage, uploadImage } from "./storage";
import type { IProfile } from "./profile";

// supabase/schema.sql의 posts 테이블 + 작성자 프로필(조인)
export interface IPost {
  id: string;
  user_id: string;
  post: string;
  photo: string | null;
  created_at: string;
  // 작성자 프로필. 탈퇴 등으로 프로필이 없으면 null
  profiles: Pick<IProfile, "username" | "avatar_url"> | null;
}

export const POST_MAX_LENGTH = 800;
export const PAGE_SIZE = 25;

// 게시글 이미지 경로: posts 버킷의 {작성자 id}/{게시글 id}
const photoPath = (userId: string, postId: string) => `${userId}/${postId}`;

// posts.user_id → profiles.id 외래 키를 따라 작성자 프로필을 함께 가져온다. (SQL의 JOIN)
// 외래 키 이름을 적어서 auth.users 쪽 외래 키와 헷갈리지 않게 한다.
const POST_COLUMNS =
  "id, user_id, post, photo, created_at, profiles!posts_user_id_profiles_fkey(username, avatar_url)";

// 최신 글부터 limit개. userId를 주면 그 사람의 글만 가져온다.
export async function fetchPosts({
  userId,
  limit = PAGE_SIZE,
}: {
  userId?: string;
  limit?: number;
} = {}): Promise<IPost[]> {
  let query = supabase
    .from("posts")
    .select(POST_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query;
  if (error) throw error;
  return data as unknown as IPost[];
}

export async function createPost({
  userId,
  post,
  file,
}: {
  userId: string;
  post: string;
  file: File | null;
}) {
  // id를 미리 만들어 두면 이미지 업로드 → 글 저장을 한 번의 insert로 끝낼 수 있다.
  const id = crypto.randomUUID();
  const path = photoPath(userId, id);
  const photo = file ? await uploadImage("posts", path, file) : null;

  const { error } = await supabase
    .from("posts")
    .insert({ id, user_id: userId, post, photo });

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

// 글을 지우고, 사진까지 지웠는지 돌려준다.
// 글이 지워진 뒤 사진만 실패한 경우는 "삭제 실패"가 아니므로 에러를 던지지 않는다.
export async function deletePost({
  id,
  userId,
  hasPhoto,
}: {
  id: string;
  userId: string;
  hasPhoto: boolean;
}): Promise<{ photoRemoved: boolean }> {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;

  if (hasPhoto) {
    try {
      await removeImage("posts", photoPath(userId, id));
    } catch (e) {
      console.error(e);
      return { photoRemoved: false };
    }
  }
  return { photoRemoved: true };
}
