-- Books friends send each other: "you would like this one". Only a pointer to a
-- book everyone can open. Private books are shared with share_book instead.

begin;

create table public.book_tips (
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  book text not null check (char_length(book) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (sender, receiver, book),
  check (sender <> receiver)
);
create index book_tips_receiver_idx on public.book_tips (receiver, created_at desc);

alter table public.book_tips enable row level security;
revoke all on public.book_tips from anon, authenticated;
grant select, delete on public.book_tips to authenticated;
create policy "Both friends see it" on public.book_tips for select to authenticated
  using ((select auth.uid()) in (sender, receiver));
create policy "Either friend takes it away" on public.book_tips for delete to authenticated
  using ((select auth.uid()) in (sender, receiver));

-- The only way to send one. Says whether it was sent.
create function public.send_book(p_book text, p_friend uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or p_book !~ '^[a-z0-9-]{1,80}$' then return false; end if;
  if not exists (select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = me and f.addressee = p_friend)
        or (f.requester = p_friend and f.addressee = me)))
  then return false; end if;
  if p_book like 'own-%' and not exists (select 1 from public.author_books b
    where b.slug = p_book and not b.is_private)
  then return false; end if;
  -- Nobody needs a hundred books at once.
  if (select count(*) from public.book_tips t
    where t.sender = me and t.receiver = p_friend) >= 100
  then return false; end if;
  insert into public.book_tips (sender, receiver, book) values (me, p_friend, p_book)
    on conflict do nothing;
  return true;
end;
$$;
revoke all on function public.send_book from public, anon;
grant execute on function public.send_book to authenticated;

-- When a friendship ends, so do the books between them.
create function private.end_book_tips() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.book_tips t
    where (t.sender = old.requester and t.receiver = old.addressee)
       or (t.sender = old.addressee and t.receiver = old.requester);
  return null;
end;
$$;
revoke all on function private.end_book_tips from public, anon, authenticated;
create trigger end_book_tips after delete on public.friendships
  for each row execute function private.end_book_tips();
notify pgrst, 'reload schema';

commit;
