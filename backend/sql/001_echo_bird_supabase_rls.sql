-- ECHO BIRD: Non-destructive Supabase Postgres, pgvector, RLS, and Storage setup
-- Run in Supabase SQL Editor. Safe to re-run; preserves existing tables and rows.

create extension if not exists vector with schema extensions;

-- 1. Extend public.documents with user ownership, metadata, and timestamps
alter table public.documents
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists file_type text,
  add column if not exists size_bytes bigint not null default 0,
  add column if not exists chunks_count integer not null default 0,
  add column if not exists summary text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_uploaded_at on public.documents(uploaded_at desc);

-- 2. Extend public.document_chunks with user ownership and updated_at timestamp
alter table public.document_chunks
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_document_chunks_user_id on public.document_chunks(user_id);
create index if not exists idx_document_chunks_document_id on public.document_chunks(document_id);

-- 3. User profiles table linked 1:1 with auth.users
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role_title text default 'Workspace Member',
  department text default 'Engineering',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_documents_updated_at') then
    create trigger trg_documents_updated_at
      before update on public.documents
      for each row execute function public.set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_document_chunks_updated_at') then
    create trigger trg_document_chunks_updated_at
      before update on public.document_chunks
      for each row execute function public.set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_user_profiles_updated_at') then
    create trigger trg_user_profiles_updated_at
      before update on public.user_profiles
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- Automatically create a user_profiles row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created_echo_bird') then
    create trigger on_auth_user_created_echo_bird
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end $$;

-- 5. Grant authenticated role privileges and enable Row Level Security (RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.document_chunks to authenticated;
revoke all on public.user_profiles, public.documents, public.document_chunks from anon;

alter table public.user_profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

-- Per-user policies for user_profiles
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'user_profiles' and policyname = 'user_profiles_select_own'
  ) then
    create policy user_profiles_select_own on public.user_profiles
      for select to authenticated using (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'user_profiles' and policyname = 'user_profiles_insert_own'
  ) then
    create policy user_profiles_insert_own on public.user_profiles
      for insert to authenticated with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'user_profiles' and policyname = 'user_profiles_update_own'
  ) then
    create policy user_profiles_update_own on public.user_profiles
      for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
  end if;
end $$;

-- Per-user policies for public.documents
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'documents' and policyname = 'documents_select_own'
  ) then
    create policy documents_select_own on public.documents
      for select to authenticated using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'documents' and policyname = 'documents_insert_own'
  ) then
    create policy documents_insert_own on public.documents
      for insert to authenticated with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'documents' and policyname = 'documents_update_own'
  ) then
    create policy documents_update_own on public.documents
      for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'documents' and policyname = 'documents_delete_own'
  ) then
    create policy documents_delete_own on public.documents
      for delete to authenticated using (auth.uid() = user_id);
  end if;
end $$;

-- Per-user policies for public.document_chunks
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'document_chunks' and policyname = 'document_chunks_select_own'
  ) then
    create policy document_chunks_select_own on public.document_chunks
      for select to authenticated using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'document_chunks' and policyname = 'document_chunks_insert_own'
  ) then
    create policy document_chunks_insert_own on public.document_chunks
      for insert to authenticated with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'document_chunks' and policyname = 'document_chunks_delete_own'
  ) then
    create policy document_chunks_delete_own on public.document_chunks
      for delete to authenticated using (auth.uid() = user_id);
  end if;
end $$;

-- 6. User-aware semantic search RPC (preserves existing signature + adds optional filter_user_id)
create or replace function public.match_document_chunks(
  query_embedding extensions.vector(768),
  match_threshold real default 0.25,
  match_count int default 5,
  filter_project text default null,
  filter_department text default null,
  filter_user_id uuid default null
)
returns table (
  id uuid,
  document_id uuid,
  chunk_index integer,
  content text,
  title text,
  file_name text,
  project text,
  department text,
  uploaded_at timestamptz,
  similarity real
)
language sql
stable
as $$
  select
    c.id,
    c.document_id,
    c.chunk_index,
    c.content,
    d.title,
    d.file_name,
    d.project,
    d.department,
    d.uploaded_at,
    (1 - (c.embedding <=> query_embedding))::real as similarity
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where (1 - (c.embedding <=> query_embedding)) >= match_threshold
    and (filter_project is null or d.project = filter_project)
    and (filter_department is null or d.department = filter_department)
    and (filter_user_id is null or d.user_id = filter_user_id)
    and (auth.uid() is null or d.user_id = auth.uid())
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

grant execute on function public.match_document_chunks(
  extensions.vector, real, int, text, text, uuid
) to authenticated;

-- 7. Private Storage bucket & RLS policies (echo-bird-documents)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'echo-bird-documents',
  'echo-bird-documents',
  false,
  26214400,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 26214400,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'echo_bird_storage_select_own'
  ) then
    create policy echo_bird_storage_select_own on storage.objects
      for select to authenticated
      using (bucket_id = 'echo-bird-documents' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'echo_bird_storage_insert_own'
  ) then
    create policy echo_bird_storage_insert_own on storage.objects
      for insert to authenticated
      with check (bucket_id = 'echo-bird-documents' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'echo_bird_storage_delete_own'
  ) then
    create policy echo_bird_storage_delete_own on storage.objects
      for delete to authenticated
      using (bucket_id = 'echo-bird-documents' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;
end $$;
