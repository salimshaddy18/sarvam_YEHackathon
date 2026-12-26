-- How long someone read each book on each day. Only they can see it. The day is
-- the one in India, like every other date in the app.
begin;

create table public.reading_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  seconds integer not null check (seconds between 1 and 86400),
  primary key (user_id, day, book)
);

alter table public.reading_days enable row level security;
revoke all on public.reading_days from anon, authenticated;
grant select on public.reading_days to authenticated;
create policy "People see their own days"
  on public.reading_days for select to authenticated
  using ((select auth.uid()) = user_id);

-- The only way to add time: always today, always your own, a little at a time.
create function public.add_reading_time(p_book text, p_seconds integer)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_seconds is null or p_seconds not between 1 and 120 then
    return;
  end if;
  insert into public.reading_days as d (user_id, day, book, seconds)
    values (auth.uid(), (now() at time zone 'Asia/Kolkata')::date, p_book, p_seconds)
    on conflict (user_id, day, book)
    do update set seconds = least(86400, d.seconds + excluded.seconds);
end;
$$;
revoke all on function public.add_reading_time from public, anon;
grant execute on function public.add_reading_time to authenticated;

commit;
