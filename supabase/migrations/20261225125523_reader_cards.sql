-- The reader's card. Anyone logged in can see it, like the rest of a profile.
alter table public.profiles
  add column display_name text not null default '' check (char_length(display_name) <= 30),
  add column genres text[] not null default '{}'
    check (cardinality(genres) <= 3 and array_to_string(genres, '') ~ '^[a-z]{0,60}$'),
  add column beloved_book text not null default '' check (char_length(beloved_book) <= 80),
  add column motto text not null default '' check (char_length(motto) <= 80),
  add column emblem text not null default 'lamp' check (emblem ~ '^[a-z]{1,20}$'),
  add column frame text not null default 'lines' check (frame ~ '^[a-z]{1,20}$'),
  add column ink text not null default 'green' check (ink ~ '^[a-z]{1,20}$'),
  add column card_made_at timestamptz;

-- People change their own card, but never their username, role or join date.
grant update (display_name, genres, beloved_book, motto, emblem, frame, ink, card_made_at)
  on public.profiles to authenticated;
create policy "People change their own card"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- When and how long someone reads. Only they can see it.
create table public.reading_habits (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  moment text check (moment ~ '^[a-z]{1,20}$'),
  minutes smallint check (minutes between 1 and 600)
);
alter table public.reading_habits enable row level security;
revoke all on public.reading_habits from anon, authenticated;
grant select, insert, update on public.reading_habits to authenticated;
create policy "People see their own habits"
  on public.reading_habits for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "People add their own habits"
  on public.reading_habits for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "People change their own habits"
  on public.reading_habits for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
