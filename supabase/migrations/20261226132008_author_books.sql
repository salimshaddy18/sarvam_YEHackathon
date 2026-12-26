-- Books that authors publish here, next to the classics in lib/books/data.ts.
-- Everyone logged in can read them. Reviews, comments and voice notes use the
-- same tables as every other book. Readers' private notes stay private.

begin;

-- A few words an author writes about themselves.
alter table public.profiles add column about text not null default ''
  check (char_length(about) <= 600);
grant update (about) on public.profiles to authenticated;

create table public.author_books (
  -- The prefix keeps these apart from the slugs in lib/books/data.ts.
  slug text primary key check (slug ~ '^own-[a-z]{12}$'),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (btrim(title) <> '' and char_length(title) <= 120),
  blurb text not null check (btrim(blurb) <> '' and char_length(blurb) <= 600),
  genre text not null check (genre in
    ('classics', 'mystery', 'adventure', 'scifi', 'children', 'india', 'poetry')),
  language text not null check (language in ('en', 'hi', 'mr', 'ta')),
  opening text not null check (char_length(opening) between 1 and 400),
  pages integer not null check (pages between 1 and 20000),
  words integer not null check (words between 1 and 600000),
  -- Empty when the author gave no picture. The app then draws a cloth cover.
  cover_width integer check (cover_width between 1 and 2000),
  cover_height integer check (cover_height between 1 and 2000),
  created_at timestamptz not null default now(),
  check ((cover_width is null) = (cover_height is null))
);
create index author_books_author_key on public.author_books (author_id);

-- Kept apart, so listing books never loads whole novels. The text never
-- changes, because comments point at paragraph numbers.
create table public.author_book_texts (
  slug text primary key references public.author_books (slug) on delete cascade,
  text text not null check (char_length(text) between 1 and 600000)
);

alter table public.author_books enable row level security;
alter table public.author_book_texts enable row level security;
revoke all on public.author_books, public.author_book_texts from anon, authenticated;
grant select, delete on public.author_books to authenticated;
grant select on public.author_book_texts to authenticated;

create policy "Anyone logged in reads" on public.author_books
  for select to authenticated using (true);
create policy "Authors take down their own" on public.author_books
  for delete to authenticated using ((select auth.uid()) = author_id);
create policy "Anyone logged in reads" on public.author_book_texts
  for select to authenticated using (true);

-- The only way to publish, so a book and its text are saved together.
create function public.publish_book(
  slug text, title text, blurb text, genre text, language text, opening text,
  pages integer, words integer, body text,
  cover_width integer default null, cover_height integer default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null
    or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    or not exists (select 1 from public.profiles p where p.id = me and p.role = 'author')
  then
    raise exception 'Only authors can publish' using errcode = '42501';
  end if;
  if (select count(*) from public.author_books b where b.author_id = me) >= 20 then
    raise exception 'Too many books' using errcode = '54000';
  end if;
  insert into public.author_books
    (slug, author_id, title, blurb, genre, language, opening, pages, words, cover_width, cover_height)
  values ($1, me, btrim($2), btrim($3), $4, $5, $6, $7, $8, $10, $11);
  insert into public.author_book_texts (slug, text) values ($1, $9);
end;
$$;
revoke all on function public.publish_book from public, anon;
grant execute on function public.publish_book to authenticated;

-- How many people opened and liked each of my books. Numbers only, never who.
create function public.my_book_counts()
returns table (book text, readers bigint, likes bigint)
language sql stable security definer set search_path = '' as $$
  select b.slug,
    (select count(*) from public.reading_progress r
      where r.book = b.slug and r.user_id <> b.author_id),
    (select count(*) from public.likes l
      where l.book = b.slug and l.user_id <> b.author_id)
  from public.author_books b
  where b.author_id = auth.uid();
$$;
revoke all on function public.my_book_counts from public, anon;
grant execute on function public.my_book_counts to authenticated;

-- When a book is taken down, everything written about it goes too.
create function private.forget_book() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.comments where book = old.slug;
  delete from public.voice_notes where book = old.slug;
  delete from public.reviews where book = old.slug;
  delete from public.highlights where book = old.slug;
  delete from public.notes where book = old.slug;
  delete from public.likes where book = old.slug;
  delete from public.reading_progress where book = old.slug;
  return old;
end;
$$;
revoke all on function private.forget_book() from public;
create trigger forget_book after delete on public.author_books
  for each row execute function private.forget_book();

-- Cover pictures. Anyone can see them; authors write only in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-covers', 'book-covers', true, 1048576, array['image/jpeg']);

create policy "Authors add covers" on storage.objects for insert to authenticated
  with check (bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'author'));
create policy "Authors see their covers" on storage.objects for select to authenticated
  using (bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Authors delete their covers" on storage.objects for delete to authenticated
  using (bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
