-- Short summaries of chapters. Each is made when the first person asks for it,
-- and then shown and read aloud to everyone who asks after that.

begin;

create table public.chapter_summaries (
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  chapter integer not null check (chapter >= 0),
  language text not null check (language in ('en', 'hi', 'mr', 'ta')),
  text text not null check (char_length(text) between 1 and 4000),
  created_at timestamptz not null default now(),
  primary key (book, chapter, language)
);

-- The recordings (mp3), kept apart because they are large.
create table public.chapter_voices (
  book text not null,
  chapter integer not null,
  language text not null,
  audio bytea not null check (octet_length(audio) between 1 and 3000000),
  created_at timestamptz not null default now(),
  primary key (book, chapter, language),
  foreign key (book, chapter, language)
    references public.chapter_summaries (book, chapter, language) on delete cascade
);
-- Sound is packed already, so do not spend time packing it again.
alter table public.chapter_voices alter column audio set storage external;

alter table public.chapter_summaries enable row level security;
alter table public.chapter_voices enable row level security;
revoke all on public.chapter_summaries, public.chapter_voices from anon, authenticated;
grant select on public.chapter_summaries, public.chapter_voices to authenticated;
create policy "Anyone logged in reads" on public.chapter_summaries
  for select to authenticated using (true);
create policy "Anyone logged in reads" on public.chapter_voices
  for select to authenticated using (true);

-- The same key as for translated reviews. This is its fingerprint, not the key.
create function private.may_save(p_key text) returns boolean
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
    = 'e6727c44b8ab0f227b954ced995a7463db5a974a3b52f24b01d9aed047da9ba4';
$$;
revoke all on function private.may_save from public, anon, authenticated;

-- Returns the text that is saved, which is the first one if two people asked at once.
create function public.save_chapter_summary(
  p_key text, p_book text, p_chapter integer, p_language text, p_text text
) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.may_save(p_key) then return null; end if;
  insert into public.chapter_summaries (book, chapter, language, text)
    values (p_book, p_chapter, p_language, p_text)
    on conflict do nothing;
  return (select s.text from public.chapter_summaries s
    where s.book = p_book and s.chapter = p_chapter and s.language = p_language);
end;
$$;

-- p_audio is base64. Stops at 250 MB, so recordings never fill the database.
create function public.save_chapter_voice(
  p_key text, p_book text, p_chapter integer, p_language text, p_audio text
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.may_save(p_key)
    or pg_total_relation_size('public.chapter_voices') > 250000000
  then
    return false;
  end if;
  insert into public.chapter_voices (book, chapter, language, audio)
    values (p_book, p_chapter, p_language, decode(p_audio, 'base64'))
    on conflict do nothing;
  return true;
end;
$$;

create function public.chapter_voice(p_book text, p_chapter integer, p_language text)
returns text
language sql stable security invoker set search_path = '' as $$
  select translate(encode(v.audio, 'base64'), E'\n', '') from public.chapter_voices v
    where v.book = p_book and v.chapter = p_chapter and v.language = p_language;
$$;

revoke all on function public.save_chapter_summary, public.save_chapter_voice,
  public.chapter_voice from public, anon;
grant execute on function public.save_chapter_summary, public.save_chapter_voice,
  public.chapter_voice to authenticated;

-- When an author takes a book down, its summaries go too.
create function private.forget_chapter_summaries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.chapter_summaries where book = old.slug;
  return null;
end;
$$;
revoke all on function private.forget_chapter_summaries from public, anon, authenticated;
create trigger forget_summaries_when_taken_down
  after delete on public.author_books
  for each row execute function private.forget_chapter_summaries();

commit;
