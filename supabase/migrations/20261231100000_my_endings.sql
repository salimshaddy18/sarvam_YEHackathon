-- Person 3's "your ending": after a book, a reader says how they would have
-- told it, AI writes that version, and they keep it. Only they can see it.

begin;

create table public.my_endings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  book text not null check (book ~ '^[a-z0-9-]{1,100}$'),
  language text not null check (language in ('en', 'hi', 'mr', 'ta')),
  wish text not null check (char_length(wish) between 1 and 4000),
  story text not null check (char_length(story) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index my_endings_reader on public.my_endings (user_id, book, created_at);

alter table public.my_endings enable row level security;
revoke all on public.my_endings from anon, authenticated;
grant select, insert, delete on public.my_endings to authenticated;

create policy "Readers see their own" on public.my_endings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Readers save their own" on public.my_endings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Readers delete their own" on public.my_endings for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
