-- Person 3's tables: what people mark in books, and who their friends are.
-- A book is its slug in lib/books/data.ts. A line is a paragraph number
-- (as in data-n) and a sentence number inside it, both from 0.
--
-- Comments, voice notes and reviews are for everyone who is logged in.
-- Highlights, notes, likes and favourite authors are private.

begin;

create table public.highlights (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  paragraph integer not null check (paragraph >= 0),
  sentence integer not null check (sentence >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, book, paragraph, sentence)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  paragraph integer not null check (paragraph >= 0),
  sentence integer not null check (sentence >= 0),
  text text not null check (char_length(text) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_book_key on public.comments (book);

create table public.voice_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  paragraph integer not null check (paragraph >= 0),
  sentence integer not null check (sentence >= 0),
  seconds integer not null check (seconds between 1 and 60),
  transcript text not null default '' check (char_length(transcript) <= 2000),
  created_at timestamptz not null default now()
);
create index voice_notes_book_key on public.voice_notes (book);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  paragraph integer not null check (paragraph >= 0),
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index notes_owner_key on public.notes (user_id, book);

create table public.reviews (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  rating integer not null check (rating between 1 and 5),
  text text not null check (char_length(text) between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);
create index reviews_book_key on public.reviews (book);

create table public.likes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, book)
);

create table public.favourite_authors (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author text not null check (author ~ '^[a-z0-9-]{1,80}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, author)
);

create table public.friendships (
  requester uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- One friendship per pair, whoever asked.
create unique index friendships_pair_key
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table public.profile_settings (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  visibility text not null default 'friends' check (visibility in ('public', 'friends'))
);

do $$
declare t text;
begin
  foreach t in array array['highlights', 'comments', 'voice_notes', 'notes', 'reviews',
    'likes', 'favourite_authors', 'friendships', 'profile_settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, delete on public.%I to authenticated', t);
  end loop;

  -- Only their owner sees these.
  foreach t in array array['highlights', 'notes', 'likes', 'favourite_authors', 'profile_settings']
  loop
    execute format('create policy "Own rows" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;

  -- Everyone logged in reads these. Only the writer adds, changes or deletes.
  foreach t in array array['comments', 'voice_notes', 'reviews']
  loop
    execute format('create policy "Anyone logged in reads" on public.%I for select
      to authenticated using (true)', t);
    execute format('create policy "People add their own" on public.%I for insert
      to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "People change their own" on public.%I for update
      to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "People delete their own" on public.%I for delete
      to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;

grant update (transcript) on public.voice_notes to authenticated;
grant update on public.reviews, public.profile_settings to authenticated;
grant update (status) on public.friendships to authenticated;

create policy "Both people see it" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
create policy "People send their own requests" on public.friendships for insert to authenticated
  with check ((select auth.uid()) = requester and status = 'pending');
create policy "Only the person asked accepts" on public.friendships for update to authenticated
  using ((select auth.uid()) = addressee) with check (status = 'accepted');
create policy "Either person ends it" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));

-- The recordings. Each person writes only inside the folder named after their id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-notes', 'voice-notes', false, 2097152, array['audio/*']);

create policy "Voice notes can be heard" on storage.objects for select to authenticated
  using (bucket_id = 'voice-notes');
create policy "People upload their own voice notes" on storage.objects for insert to authenticated
  with check (bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "People delete their own voice notes" on storage.objects for delete to authenticated
  using (bucket_id = 'voice-notes'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
