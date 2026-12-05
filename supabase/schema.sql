-- Starlight & Velvet — user-owned story data
create extension if not exists pgcrypto;

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Story',
  synopsis text not null default '',
  genre text not null default '',
  status text not null default 'Brainstorming' check (status in ('Brainstorming', 'Drafting', 'Editing', 'Completed')),
  folder_group text not null default 'Main Drafts',
  cover_url text,
  cover_gradient text not null default 'linear-gradient(145deg, #503071, #211531)',
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Chapter One',
  content_json jsonb not null default '{}'::jsonb,
  content_text text not null default '',
  order_index integer not null default 0,
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, story_id, user_id),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade
);

create table if not exists public.chapter_snapshots (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Snapshot',
  content_json jsonb not null default '{}'::jsonb,
  word_count integer not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now(),
  foreign key (chapter_id, user_id) references public.chapters(id, user_id) on delete cascade
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'New Character',
  age text not null default '',
  role text not null default 'Supporting',
  appearance text not null default '',
  personality text not null default '',
  motivation text not null default '',
  flaw text not null default '',
  arc text not null default '',
  avatar_url text,
  vision_board_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, story_id, user_id),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade
);

-- Add the structured character-build fields when upgrading from an earlier schema.
alter table public.characters add column if not exists height text not null default '';
alter table public.characters add column if not exists hair text not null default '';
alter table public.characters add column if not exists eyes text not null default '';
alter table public.characters add column if not exists scars text not null default '';
alter table public.characters add column if not exists signature_style text not null default '';
alter table public.characters add column if not exists traits text[] not null default '{}';
alter table public.characters add column if not exists fears text not null default '';

create table if not exists public.character_relationships (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_character_id uuid not null,
  target_character_id uuid not null,
  relationship_label text not null default '',
  check (source_character_id <> target_character_id),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade,
  foreign key (source_character_id, story_id, user_id) references public.characters(id, story_id, user_id) on delete cascade,
  foreign key (target_character_id, story_id, user_id) references public.characters(id, story_id, user_id) on delete cascade
);

create table if not exists public.plot_nodes (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Plot Point',
  description text not null default '',
  thread_color text not null default 'main',
  linked_chapter_id uuid,
  pos_x double precision not null default 0,
  pos_y double precision not null default 0,
  unique (id, user_id),
  unique (id, story_id, user_id),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade,
  foreign key (linked_chapter_id, story_id, user_id) references public.chapters(id, story_id, user_id) on delete set null (linked_chapter_id)
);

create table if not exists public.plot_edges (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_node_id uuid not null,
  target_node_id uuid not null,
  label text not null default '',
  thread_color text not null default 'main',
  check (source_node_id <> target_node_id),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade,
  foreign key (source_node_id, story_id, user_id) references public.plot_nodes(id, story_id, user_id) on delete cascade,
  foreign key (target_node_id, story_id, user_id) references public.plot_nodes(id, story_id, user_id) on delete cascade
);

create table if not exists public.scratchpad_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  story_id uuid,
  content text not null default '',
  updated_at timestamptz not null default now(),
  foreign key (story_id, user_id) references public.stories(id, user_id) on delete cascade
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'starlight-purple' check (theme in ('starlight-purple', 'book-parchment', 'midnight-teal')),
  daily_word_goal integer not null default 500 check (daily_word_goal >= 0),
  sound_enabled boolean not null default true
);

-- Lightweight public endpoint used by the scheduled Supabase keep-alive workflow.
create or replace function public.keep_alive_ping()
returns jsonb
language sql
immutable
parallel safe
as $$
  select jsonb_build_object('status', 'ok');
$$;

revoke all on function public.keep_alive_ping() from public;
grant execute on function public.keep_alive_ping() to anon;

create index if not exists stories_user_updated_idx on public.stories(user_id, updated_at desc);
create index if not exists chapters_story_order_idx on public.chapters(user_id, story_id, order_index);
create index if not exists characters_story_idx on public.characters(user_id, story_id);
create index if not exists plot_nodes_story_idx on public.plot_nodes(user_id, story_id);
create index if not exists plot_edges_story_idx on public.plot_edges(user_id, story_id);

-- Enable row-level security and require the authenticated owner for every operation.
do $$
declare table_name text;
begin
  foreach table_name in array array['stories','chapters','chapter_snapshots','characters','character_relationships','plot_nodes','plot_edges','scratchpad_notes','user_preferences'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_owner_only', table_name);
    execute format('create policy %I on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', table_name || '_owner_only', table_name);
  end loop;
end;
$$;

-- Each object name begins with its owner UUID: <auth.uid()>/<story-id>/<file-name>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-assets', 'story-assets', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "story assets owner read" on storage.objects;
create policy "story assets owner read" on storage.objects for select to authenticated
using (bucket_id = 'story-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "story assets owner upload" on storage.objects;
create policy "story assets owner upload" on storage.objects for insert to authenticated
with check (bucket_id = 'story-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "story assets owner update" on storage.objects;
create policy "story assets owner update" on storage.objects for update to authenticated
using (bucket_id = 'story-assets' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'story-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "story assets owner delete" on storage.objects;
create policy "story assets owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'story-assets' and (storage.foldername(name))[1] = auth.uid()::text);
