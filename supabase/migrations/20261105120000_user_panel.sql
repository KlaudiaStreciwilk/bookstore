-- User panel: profiles, shelves, ratings, reviews, reading goals and activity.
-- Books stay in lib/data/mock.ts, so `book_id` is plain text checked by the server actions.
-- Row Level Security is the final guard: every table allows writes to the row owner only.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  -- Path inside the "avatars" bucket, never a free-form URL.
  avatar_path text check (avatar_path ~ '^[a-zA-Z0-9/_.-]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
-- Author names and avatars appear next to public reviews.
create policy "Profiles are public" on public.profiles for select to anon, authenticated using (true);
create policy "Users update their own profile" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Every new account gets a profile, named at sign-up or after the e-mail address.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  if char_length(requested_name) < 2 then
    requested_name := rpad(split_part(coalesce(new.email, 'czytelnik'), '@', 1), 2, '_');
  end if;
  insert into public.profiles (id, display_name) values (new.id, left(requested_name, 40));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Shelves and favorites -----------------------------------------------------

create table public.user_books (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id text not null check (char_length(book_id) between 1 and 200),
  -- Empty for a book that is only a favorite.
  status text check (status in ('want_to_read', 'reading', 'read')),
  is_favorite boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index user_books_user_status_idx on public.user_books (user_id, status);

create or replace function public.track_read_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from 'read' then
    new.read_at = null;
  elsif tg_op = 'INSERT' or old.status is distinct from 'read' then
    new.read_at = now();
  else
    new.read_at = old.read_at;
  end if;
  return new;
end;
$$;

create trigger user_books_track_read_at
  before insert or update on public.user_books
  for each row execute function public.track_read_at();

create trigger user_books_touch_updated_at
  before update on public.user_books
  for each row execute function public.touch_updated_at();

alter table public.user_books enable row level security;
create policy "Users manage their own books" on public.user_books for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Ratings -------------------------------------------------------------------

create table public.ratings (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id text not null check (char_length(book_id) between 1 and 200),
  value smallint not null check (value between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index ratings_book_idx on public.ratings (book_id);

create trigger ratings_touch_updated_at
  before update on public.ratings
  for each row execute function public.touch_updated_at();

alter table public.ratings enable row level security;
create policy "Ratings are public" on public.ratings for select to anon, authenticated using (true);
create policy "Users add their own ratings" on public.ratings for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users change their own ratings" on public.ratings for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users remove their own ratings" on public.ratings for delete to authenticated
  using (auth.uid() = user_id);

create view public.book_rating_stats with (security_invoker = true) as
  select book_id, count(*)::int as votes, round(avg(value), 2)::float8 as average
  from public.ratings
  group by book_id;

-- Reviews -------------------------------------------------------------------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id text not null check (char_length(book_id) between 1 and 200),
  title text check (char_length(title) <= 120),
  body text not null check (char_length(btrim(body)) between 20 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create index reviews_book_idx on public.reviews (book_id, created_at desc);

create trigger reviews_touch_updated_at
  before update on public.reviews
  for each row execute function public.touch_updated_at();

alter table public.reviews enable row level security;
create policy "Reviews are public" on public.reviews for select to anon, authenticated using (true);
create policy "Users add their own reviews" on public.reviews for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users change their own reviews" on public.reviews for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users remove their own reviews" on public.reviews for delete to authenticated
  using (auth.uid() = user_id);

-- Reading goals -------------------------------------------------------------

create table public.reading_goals (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  year int not null check (year between 2000 and 2100),
  target int not null check (target between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

create trigger reading_goals_touch_updated_at
  before update on public.reading_goals
  for each row execute function public.touch_updated_at();

alter table public.reading_goals enable row level security;
create policy "Users manage their own goals" on public.reading_goals for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Activity (append-only) ----------------------------------------------------

create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  type text not null check (type in (
    'rating_set', 'rating_removed', 'shelf_set', 'shelf_removed', 'favorite_added', 'favorite_removed',
    'review_added', 'review_updated', 'review_removed', 'goal_set'
  )),
  book_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index activity_log_user_idx on public.activity_log (user_id, created_at desc);

alter table public.activity_log enable row level security;
create policy "Users read their own activity" on public.activity_log for select to authenticated
  using (auth.uid() = user_id);
create policy "Users add their own activity" on public.activity_log for insert to authenticated
  with check (auth.uid() = user_id);

-- Table access (RLS above decides which rows) -------------------------------

grant select on public.profiles, public.ratings, public.reviews, public.book_rating_stats to anon, authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;
grant insert, update, delete on public.ratings, public.reviews to authenticated;
grant select, insert, update, delete on public.user_books, public.reading_goals to authenticated;
grant select, insert on public.activity_log to authenticated;

-- Avatars -------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Files live under "<user id>/...", so the first folder identifies the owner.
create policy "Avatars are public" on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');
create policy "Users add their own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users change their own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users remove their own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
