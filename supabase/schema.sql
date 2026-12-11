-- 기능 요청 테이블: Supabase 대시보드 > SQL Editor 에 붙여넣고 Run
create table if not exists public.feature_requests (
  id bigint generated always as identity primary key,
  name text check (name is null or char_length(name) <= 30),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.feature_requests enable row level security;

-- 누구나 읽기 / 쓰기만 가능 (수정·삭제는 대시보드에서 관리자만)
create policy "anyone can read requests"
  on public.feature_requests for select
  to anon, authenticated
  using (true);

create policy "anyone can add requests"
  on public.feature_requests for insert
  to anon, authenticated
  with check (true);
