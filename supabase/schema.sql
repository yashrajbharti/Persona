-- =============================================================================
-- Project Persona — Complete Supabase PostgreSQL Schema & Row Level Security
-- Covers Issues #4 (Stickers & Logs DB), #7 (Auth/Profiles), #8 (Friendships),
-- #9 (Social Mood Sharing & Widget Config), #11 (Custom Emoji Requests), & #13
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text,
  email text,
  avatar_url text,
  active_pack_id text not null default 'persona-classic',
  widget_target_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_profiles_email on public.profiles (lower(email));

-- Auto-create profile row on Supabase Auth signup (Google OAuth or Email/Password)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
begin
  base_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'user'), '@', 1)
  );
  base_username := lower(regexp_replace(base_username, '[^a-zA-Z0-9_]', '', 'g'));
  if length(base_username) < 3 then
    base_username := 'persona_' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles (id, username, display_name, email, avatar_url)
  values (
    new.id,
    base_username || '_' || substr(new.id::text, 1, 4),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', base_username),
    new.email,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. FRIENDSHIPS (Issues #8, #9, #13)
-- -----------------------------------------------------------------------------
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_no_self check (sender_id <> receiver_id),
  constraint friendships_unique_pair unique (sender_id, receiver_id)
);

create index if not exists idx_friendships_sender on public.friendships (sender_id, status);
create index if not exists idx_friendships_receiver on public.friendships (receiver_id, status);

-- Helper function: true if two users share an accepted friendship
create or replace function public.are_friends(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and (
        (f.sender_id = user_a and f.receiver_id = user_b)
        or (f.sender_id = user_b and f.receiver_id = user_a)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. STICKER PACKS & STICKERS (Issues #3, #4, #5, #12)
-- -----------------------------------------------------------------------------
create table if not exists public.sticker_packs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text default '',
  source_type text not null default 'ai' check (source_type in ('builtin', 'ai', 'custom_order')),
  style_preset text default '3d-vinyl',
  is_public boolean not null default false,
  preview_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.stickers (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.sticker_packs (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  emotion_category text not null default 'positive',
  image_url text not null,
  is_transparent boolean not null default true,
  prompt text,
  seed text,
  created_at timestamptz not null default now()
);

create index if not exists idx_stickers_pack on public.stickers (pack_id);

-- -----------------------------------------------------------------------------
-- 4. DAILY EMOTION LOGS (Issues #4, #9)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  log_date date not null,
  emotion text not null,
  sticker_file text not null,
  sticker_url text,
  pack_id text not null default 'persona-classic',
  comment text default '',
  detected_via text not null default 'manual' check (detected_via in ('manual', 'biometric', 'biometric_edited')),
  confidence real,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_logs_unique_user_date unique (user_id, log_date)
);

create index if not exists idx_daily_logs_user_date on public.daily_logs (user_id, log_date desc);

-- -----------------------------------------------------------------------------
-- 5. CUSTOM EMOJI PACK REQUESTS — ASYNC PAID SERVICE (Issue #11)
-- -----------------------------------------------------------------------------
create table if not exists public.custom_emoji_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  pack_name text not null,
  style_preset text not null default '3d-pixar',
  tier text not null default 'studio-12' check (tier in ('studio-12', 'pro-36')),
  price_cents integer not null default 900,
  notes text default '',
  reference_images jsonb not null default '[]'::jsonb,
  status text not null default 'submitted' check (status in ('submitted', 'processing', 'quality_review', 'delivered')),
  delivered_pack_id uuid references public.sticker_packs (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_custom_requests_user on public.custom_emoji_requests (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.sticker_packs enable row level security;
alter table public.stickers enable row level security;
alter table public.daily_logs enable row level security;
alter table public.custom_emoji_requests enable row level security;

-- Profiles: authenticated users can search profiles; only owner can update
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Friendships: visible to sender or receiver; sender creates pending; receiver accepts/declines
drop policy if exists "friendships_select_participants" on public.friendships;
create policy "friendships_select_participants"
  on public.friendships for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists "friendships_insert_sender" on public.friendships;
create policy "friendships_insert_sender"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = sender_id and status = 'pending');

drop policy if exists "friendships_update_receiver" on public.friendships;
create policy "friendships_update_receiver"
  on public.friendships for update
  to authenticated
  using (auth.uid() = receiver_id)
  with check (auth.uid() = receiver_id and status in ('accepted', 'declined'));

drop policy if exists "friendships_delete_participants" on public.friendships;
create policy "friendships_delete_participants"
  on public.friendships for delete
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- Daily Logs: owner has full CRUD; ACCEPTED FRIENDS can SELECT (Issue #9 & #13 RLS!)
drop policy if exists "daily_logs_select_own_or_friends" on public.daily_logs;
create policy "daily_logs_select_own_or_friends"
  on public.daily_logs for select
  to authenticated
  using (
    auth.uid() = user_id
    or public.are_friends(auth.uid(), user_id)
  );

drop policy if exists "daily_logs_insert_own" on public.daily_logs;
create policy "daily_logs_insert_own"
  on public.daily_logs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "daily_logs_update_own" on public.daily_logs;
create policy "daily_logs_update_own"
  on public.daily_logs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "daily_logs_delete_own" on public.daily_logs;
create policy "daily_logs_delete_own"
  on public.daily_logs for delete
  to authenticated
  using (auth.uid() = user_id);

-- Sticker Packs & Stickers: owner CRUD; public packs readable by all authenticated users
drop policy if exists "sticker_packs_select" on public.sticker_packs;
create policy "sticker_packs_select"
  on public.sticker_packs for select
  to authenticated
  using (auth.uid() = owner_id or is_public = true);

drop policy if exists "sticker_packs_write_own" on public.sticker_packs;
create policy "sticker_packs_write_own"
  on public.sticker_packs for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "stickers_select" on public.stickers;
create policy "stickers_select"
  on public.stickers for select
  to authenticated
  using (
    auth.uid() = owner_id
    or exists (
      select 1 from public.sticker_packs p
      where p.id = stickers.pack_id and p.is_public = true
    )
  );

drop policy if exists "stickers_write_own" on public.stickers;
create policy "stickers_write_own"
  on public.stickers for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Custom Emoji Requests: owner only
drop policy if exists "custom_requests_select_own" on public.custom_emoji_requests;
create policy "custom_requests_select_own"
  on public.custom_emoji_requests for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "custom_requests_insert_own" on public.custom_emoji_requests;
create policy "custom_requests_insert_own"
  on public.custom_emoji_requests for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "custom_requests_update_own" on public.custom_emoji_requests;
create policy "custom_requests_update_own"
  on public.custom_emoji_requests for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 7. OPTIONAL STORAGE BUCKETS (run once in Supabase Dashboard or SQL editor)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('persona-stickers', 'persona-stickers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('custom-references', 'custom-references', false)
on conflict (id) do nothing;
