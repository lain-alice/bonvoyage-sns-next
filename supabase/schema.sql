-- Bon Voyage! Supabase 스키마
-- Supabase 대시보드 > SQL Editor에 전체를 붙여넣고 Run 하세요.
-- 여러 번 실행해도 안전하도록 작성되어 있습니다.

-- =========================================================
-- 1. posts 테이블 (Firebase의 posts 컬렉션에 해당)
-- =========================================================
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  username    text not null,
  post        text not null check (char_length(post) between 1 and 800),
  photo       text,
  created_at  timestamptz not null default now()
);

-- 타임라인(최신순), 프로필(내 글 최신순) 조회용 인덱스
create index if not exists posts_created_at_idx
  on public.posts (created_at desc);
create index if not exists posts_user_id_created_at_idx
  on public.posts (user_id, created_at desc);

-- =========================================================
-- 2. RLS (Firebase 보안 규칙에 해당)
--    RLS를 켜면 아래 정책으로 허용한 것 외에는 전부 막힙니다.
-- =========================================================
alter table public.posts enable row level security;

-- 로그인한 사용자는 모든 글을 볼 수 있음
drop policy if exists "posts: 로그인 사용자 조회" on public.posts;
create policy "posts: 로그인 사용자 조회"
  on public.posts for select
  to authenticated
  using (true);

-- 본인 이름으로만 글 작성 가능
drop policy if exists "posts: 본인 글 작성" on public.posts;
create policy "posts: 본인 글 작성"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 본인 글만 수정 가능 (작성자를 다른 사람으로 바꾸는 것도 막음)
drop policy if exists "posts: 본인 글 수정" on public.posts;
create policy "posts: 본인 글 수정"
  on public.posts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 본인 글만 삭제 가능
drop policy if exists "posts: 본인 글 삭제" on public.posts;
create policy "posts: 본인 글 삭제"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================================
-- 3. Realtime (Firebase의 onSnapshot에 해당)
-- =========================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'posts'
  ) then
    alter publication supabase_realtime add table public.posts;
  end if;
end $$;

-- =========================================================
-- 4. Storage 버킷 (Firebase Storage에 해당)
--    파일 경로 규칙: {user_id}/{파일명}
--    public 버킷이라 이미지 URL은 누구나 볼 수 있고,
--    업로드/수정/삭제는 본인 폴더에만 가능합니다.
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('posts',   'posts',   true, 5242880, array['image/*']),  -- 5MB
  ('avatars', 'avatars', true, 5242880, array['image/*'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 본인 폴더 조회 (덮어쓰기 업로드에 필요)
drop policy if exists "storage: 본인 폴더 조회" on storage.objects;
create policy "storage: 본인 폴더 조회"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 업로드" on storage.objects;
create policy "storage: 본인 폴더 업로드"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 수정" on storage.objects;
create policy "storage: 본인 폴더 수정"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 삭제" on storage.objects;
create policy "storage: 본인 폴더 삭제"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
