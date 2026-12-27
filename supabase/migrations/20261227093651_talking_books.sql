-- Who a reader can talk to in each book. Found when the first person asks, then
-- kept for everyone. The talks themselves are never saved.

begin;

create table public.book_characters (
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  language text not null check (language in ('en', 'hi', 'mr', 'ta')),
  people jsonb not null check (jsonb_typeof(people) = 'array' and char_length(people::text) < 8000),
  created_at timestamptz not null default now(),
  primary key (book, language)
);
alter table public.book_characters enable row level security;
revoke all on public.book_characters from anon, authenticated;
grant select on public.book_characters to authenticated;
create policy "Anyone logged in reads" on public.book_characters
  for select to authenticated using (true);
create policy "Private books are only for those invited" on public.book_characters
  as restrictive for all to authenticated
  using (book not like 'own-%' or private.may_open(book));

-- Returns the list that is saved, which is the first one if two people asked at once.
create function public.save_book_characters(p_key text, p_book text, p_language text, p_people jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.may_save(p_key) or not private.may_open(p_book)
  then return null; end if;
  insert into public.book_characters (book, language, people)
    values (p_book, p_language, p_people) on conflict do nothing;
  return (select c.people from public.book_characters c
    where c.book = p_book and c.language = p_language);
end;
$$;

-- Every answer spends credits, so each person has a number of them a day.
create table public.book_talks (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  answers integer not null default 0,
  primary key (user_id, day)
);
alter table public.book_talks enable row level security;
revoke all on public.book_talks from anon, authenticated;

-- Counts one more answer. False when today's are used up.
create function public.count_book_talk() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  most integer := case when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    then 20 else 100 end;
begin
  if me is null then return false; end if;
  insert into public.book_talks as t (user_id, day, answers)
    values (me, (now() at time zone 'Asia/Kolkata')::date, 1)
    on conflict (user_id, day) do update set answers = t.answers + 1
      where t.answers < most;
  return found;
end;
$$;

revoke all on function public.save_book_characters, public.count_book_talk from public, anon;
grant execute on function public.save_book_characters, public.count_book_talk to authenticated;

-- When a book is taken down, its characters go too.
create function private.forget_book_characters() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.book_characters where book = old.slug;
  return null;
end;
$$;
revoke all on function private.forget_book_characters from public, anon, authenticated;
create trigger forget_characters_when_taken_down
  after delete on public.author_books
  for each row execute function private.forget_book_characters();
notify pgrst, 'reload schema';

commit;
