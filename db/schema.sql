create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  avatar_url text,
  bio text,
  upi_id text,
  website text,
  instagram text,
  twitter text,
  contact_email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null,
  image_url text not null,
  price numeric(12,2) not null default 0,
  artist_id uuid not null references public.profiles(id) on delete cascade,
  artist_name text,
  description text,
  visibility text not null default 'public' check (visibility in ('public','private'))
);

create index if not exists idx_artworks_artist on public.artworks(artist_id);
create index if not exists idx_artworks_created on public.artworks(created_at desc);

create table if not exists public.interactions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  type text not null check (type in ('like','save')),
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id, type)
);

create index if not exists idx_interactions_artwork on public.interactions(artwork_id);
create index if not exists idx_interactions_user on public.interactions(user_id);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id)
);

create index if not exists idx_follows_following on public.follows(following_id);
create index if not exists idx_follows_follower on public.follows(follower_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_comments_artwork on public.comments(artwork_id);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text unique not null
);

create table if not exists public.artwork_tags (
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (artwork_id, tag_id)
);

create index if not exists idx_artwork_tags_artwork on public.artwork_tags(artwork_id);
create index if not exists idx_artwork_tags_tag on public.artwork_tags(tag_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  payer_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null,
  currency text not null default 'INR',
  status text not null check (status in ('initiated','completed','failed')),
  upi_intent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_artwork on public.payments(artwork_id);
create index if not exists idx_payments_payer on public.payments(payer_id);

create table if not exists public.purchases (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);

alter table public.profiles enable row level security;
alter table public.artworks enable row level security;
alter table public.interactions enable row level security;
alter table public.follows enable row level security;
alter table public.comments enable row level security;
alter table public.tags enable row level security;
alter table public.artwork_tags enable row level security;
alter table public.payments enable row level security;
alter table public.purchases enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select using (true);

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
for insert with check (auth.uid() = id);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
for update using (auth.uid() = id);

drop policy if exists artworks_select on public.artworks;
create policy artworks_select on public.artworks
for select using (visibility = 'public' or auth.uid() = artist_id);

drop policy if exists artworks_insert on public.artworks;
create policy artworks_insert on public.artworks
for insert with check (auth.uid() = artist_id);

drop policy if exists artworks_update on public.artworks;
create policy artworks_update on public.artworks
for update using (auth.uid() = artist_id);

drop policy if exists artworks_delete on public.artworks;
create policy artworks_delete on public.artworks
for delete using (auth.uid() = artist_id);

drop policy if exists interactions_select on public.interactions;
create policy interactions_select on public.interactions
for select using (true);

drop policy if exists interactions_insert on public.interactions;
create policy interactions_insert on public.interactions
for insert with check (auth.uid() = user_id);

drop policy if exists interactions_delete on public.interactions;
create policy interactions_delete on public.interactions
for delete using (auth.uid() = user_id);

drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows
for select using (true);

drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows
for insert with check (auth.uid() = follower_id);

drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows
for delete using (auth.uid() = follower_id);

drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments
for select using (true);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments
for insert with check (auth.uid() = author_id);

drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments
for delete using (auth.uid() = author_id);

drop policy if exists tags_select on public.tags;
create policy tags_select on public.tags
for select using (true);

drop policy if exists tags_insert on public.tags;
create policy tags_insert on public.tags
for insert with check (true);

drop policy if exists artwork_tags_select on public.artwork_tags;
create policy artwork_tags_select on public.artwork_tags
for select using (true);

drop policy if exists artwork_tags_insert on public.artwork_tags;
create policy artwork_tags_insert on public.artwork_tags
for insert with check (
  exists (
    select 1 from public.artworks a
    where a.id = artwork_id and auth.uid() = a.artist_id
  )
);

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
for select using (
  auth.uid() = payer_id or
  exists (
    select 1 from public.artworks a where a.id = artwork_id and auth.uid() = a.artist_id
  )
);

drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments
for insert with check (auth.uid() = payer_id);

drop policy if exists purchases_select on public.purchases;
create policy purchases_select on public.purchases
for select using (
  auth.uid() = user_id or
  exists (
    select 1 from public.artworks a where a.id = artwork_id and auth.uid() = a.artist_id
  )
);

drop policy if exists purchases_insert on public.purchases;
create policy purchases_insert on public.purchases
for insert with check (auth.uid() = user_id);

alter table storage.objects enable row level security;

drop policy if exists avatars_select on storage.objects;
create policy avatars_select on storage.objects
for select using (bucket_id = 'avatars');

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'avatars' and name like auth.uid()::text || '/%');

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects
for update to authenticated
using (bucket_id = 'avatars' and name like auth.uid()::text || '/%');

drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects
for delete to authenticated
using (bucket_id = 'avatars' and name like auth.uid()::text || '/%');

drop policy if exists artworks_select_storage on storage.objects;
create policy artworks_select_storage on storage.objects
for select using (bucket_id = 'artworks');

drop policy if exists artworks_insert_storage on storage.objects;
create policy artworks_insert_storage on storage.objects
for insert to authenticated
with check (bucket_id = 'artworks' and name like auth.uid()::text || '/%');

drop policy if exists artworks_update_storage on storage.objects;
create policy artworks_update_storage on storage.objects
for update to authenticated
using (bucket_id = 'artworks' and name like auth.uid()::text || '/%');

drop policy if exists artworks_delete_storage on storage.objects;
create policy artworks_delete_storage on storage.objects
for delete to authenticated
using (bucket_id = 'artworks' and name like auth.uid()::text || '/%');
