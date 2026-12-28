-- Person 3's page bookmarks: the woven ribbon a reader leaves in a book. Only
-- they can see it. `paragraph` is data-n, and `letter` is how far into it the
-- bookmarked page began, so the place holds on every screen and text size.

begin;

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z0-9-]{1,100}$'),
  paragraph integer not null check (paragraph >= 0),
  letter integer not null check (letter >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, book, paragraph, letter)
);

alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

create policy "Readers see their own" on public.bookmarks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Readers add their own" on public.bookmarks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Readers remove their own" on public.bookmarks for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
