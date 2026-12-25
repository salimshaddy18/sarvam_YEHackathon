-- Two more answers for the reader's own book: the first line that caught them,
-- kept as that book's slug, and their reading quirks.
alter table public.profiles
  add column opening_book text not null default '' check (opening_book ~ '^[a-z-]{0,60}$'),
  add column quirks text[] not null default '{}'
    check (cardinality(quirks) <= 4 and array_to_string(quirks, '') ~ '^[a-z]{0,80}$');
grant update (opening_book, quirks) on public.profiles to authenticated;
