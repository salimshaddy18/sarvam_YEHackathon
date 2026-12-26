-- Books people add for themselves. They use the same tables as published books,
-- but only the person who added one, and up to five friends they pick, can see
-- it or anything written about it.

begin;

-- Who wrote these books. Facts from Open Library and Wikipedia, for everyone.
create table public.book_writers (
  slug text primary key check (slug ~ '^w-[a-z0-9-]{1,60}$'),
  name text not null check (btrim(name) <> '' and char_length(name) <= 120),
  born integer,
  died integer,
  -- A few sentences, and the title of their Wikipedia page, by language.
  about jsonb not null default '{}' check (pg_column_size(about) <= 16000),
  wiki jsonb not null default '{}' check (pg_column_size(wiki) <= 4000),
  created_at timestamptz not null default now()
);
create index book_writers_name on public.book_writers (lower(name));
alter table public.book_writers enable row level security;
revoke all on public.book_writers from anon, authenticated;
grant select on public.book_writers to authenticated;
create policy "Anyone logged in reads" on public.book_writers
  for select to authenticated using (true);

-- Only our server saves them, so nobody can write lies about an author.
create function public.save_book_writer(
  p_key text, p_slug text, p_name text, p_born integer, p_died integer,
  p_about jsonb, p_wiki jsonb
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.may_save(p_key) then return false; end if;
  insert into public.book_writers as w (slug, name, born, died, about, wiki)
    values (p_slug, p_name, p_born, p_died, p_about, p_wiki)
    on conflict (slug) do update
      set about = excluded.about, wiki = excluded.wiki,
        born = excluded.born, died = excluded.died
      where w.about = '{}'::jsonb;
  return true;
end;
$$;

alter table public.author_books
  add column is_private boolean not null default false,
  -- The real author. For published books, that is the account itself.
  add column writer text check (btrim(writer) <> '' and char_length(writer) <= 120),
  -- Their page: one in book_writers, or one of the classics' authors.
  add column writer_slug text check (writer_slug ~ '^[a-z0-9-]{1,80}$'),
  add constraint author_books_private_check check (is_private = (writer is not null));

alter table public.author_book_texts drop constraint author_book_texts_text_check;
alter table public.author_book_texts add constraint author_book_texts_text_check
  check (char_length(text) between 1 and 2000000);

create table public.book_shares (
  slug text not null references public.author_books (slug) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (slug, user_id)
);
create index book_shares_user_key on public.book_shares (user_id);

create function private.owns_book(p_book text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.author_books b
    where b.slug = p_book and b.author_id = auth.uid());
$$;

-- True for every book that is not private.
create function private.may_open(p_book text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.author_books b
    where b.slug = p_book and b.is_private
      and b.author_id is distinct from auth.uid()
      and not exists (select 1 from public.book_shares s
        where s.slug = b.slug and s.user_id = auth.uid()));
$$;
revoke all on function private.owns_book, private.may_open from public, anon;
grant execute on function private.owns_book, private.may_open to authenticated;

alter table public.book_shares enable row level security;
revoke all on public.book_shares from anon, authenticated;
grant select, delete on public.book_shares to authenticated;
create policy "The owner and the friend see it" on public.book_shares
  for select to authenticated
  using ((select auth.uid()) = user_id or private.owns_book(slug));
create policy "The owner and the friend end it" on public.book_shares
  for delete to authenticated
  using ((select auth.uid()) = user_id or private.owns_book(slug));

drop policy "Anyone logged in reads" on public.author_books;
create policy "Private books are only for those invited" on public.author_books
  for select to authenticated
  using (not is_private or (select auth.uid()) = author_id or private.may_open(slug));
drop policy "Anyone logged in reads" on public.author_book_texts;
create policy "Private books are only for those invited" on public.author_book_texts
  for select to authenticated using (private.may_open(slug));

-- On top of the rules these tables already have.
do $$
declare t text;
begin
  foreach t in array array['comments', 'voice_notes', 'reviews', 'chapter_summaries',
    'chapter_voices']
  loop
    execute format('create policy "Private books are only for those invited" on public.%I
      as restrictive for all to authenticated
      using (book not like ''own-%%'' or private.may_open(book))
      with check (book not like ''own-%%'' or private.may_open(book))', t);
  end loop;
end;
$$;

-- A recording can be heard by whoever can see its voice note.
drop policy "Voice notes can be heard" on storage.objects;
create policy "Voice notes can be heard" on storage.objects for select to authenticated
  using (bucket_id = 'voice-notes' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.voice_notes v
      where v.user_id::text = (storage.foldername(objects.name))[1]
        and v.id::text = storage.filename(objects.name))));

-- The only way to add one, so a book and its text are saved together.
create function public.add_private_book(
  slug text, title text, writer text, writer_slug text, blurb text, genre text,
  language text, opening text, pages integer, words integer, body text
) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Only people with an account can add books' using errcode = '42501';
  end if;
  if (select count(*) from public.author_books b
    where b.author_id = me and b.is_private) >= 20 then
    raise exception 'Too many books' using errcode = '54000';
  end if;
  insert into public.author_books
    (slug, author_id, is_private, title, writer, writer_slug, blurb, genre, language,
      opening, pages, words)
  values ($1, me, true, btrim($2), btrim($3), $4, btrim($5), $6, $7, $8, $9, $10);
  insert into public.author_book_texts (slug, text) values ($1, $11);
end;
$$;

-- Friends only, and at most five for each book.
create function public.share_book(p_book text, p_friend uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  -- Locked, so two taps at once cannot go past the limit.
  perform 1 from public.author_books b
    where b.slug = p_book and b.author_id = me and b.is_private for update;
  if not found then return 'failed'; end if;
  if not exists (select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = me and f.addressee = p_friend)
        or (f.requester = p_friend and f.addressee = me)))
  then return 'failed'; end if;
  if exists (select 1 from public.book_shares s
    where s.slug = p_book and s.user_id = p_friend) then return 'shared'; end if;
  if (select count(*) from public.book_shares s where s.slug = p_book) >= 5
  then return 'full'; end if;
  insert into public.book_shares (slug, user_id) values (p_book, p_friend);
  return 'shared';
end;
$$;

-- When a friendship ends, so does the sharing, both ways.
create function private.unshare_books() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.book_shares s using public.author_books b
    where b.slug = s.slug
      and ((b.author_id = old.requester and s.user_id = old.addressee)
        or (b.author_id = old.addressee and s.user_id = old.requester));
  return null;
end;
$$;
revoke all on function private.unshare_books from public, anon, authenticated;
create trigger unshare_books after delete on public.friendships
  for each row execute function private.unshare_books();

revoke all on function public.save_book_writer, public.add_private_book, public.share_book
  from public, anon;
grant execute on function public.save_book_writer, public.add_private_book, public.share_book
  to authenticated;

-- Private books do not count towards the twenty an author may publish.
create or replace function public.publish_book(
  slug text, title text, blurb text, genre text, language text, opening text,
  pages integer, words integer, body text,
  cover_width integer default null, cover_height integer default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Only people with an account can publish' using errcode = '42501';
  end if;
  if (select count(*) from public.author_books b
    where b.author_id = me and not b.is_private) >= 20 then
    raise exception 'Too many books' using errcode = '54000';
  end if;
  insert into public.author_books
    (slug, author_id, title, blurb, genre, language, opening, pages, words, cover_width, cover_height)
  values ($1, me, btrim($2), btrim($3), $4, $5, $6, $7, $8, $10, $11);
  insert into public.author_book_texts (slug, text) values ($1, $9);
end;
$$;

commit;
