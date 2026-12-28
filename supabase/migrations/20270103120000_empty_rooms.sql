-- Rooms that nobody has open for five minutes go away by themselves. Scores,
-- history and achievements are kept elsewhere, so they stay.

begin;

-- Part of every Supabase plan. It runs the clean-up once a minute.
create extension if not exists pg_cron with schema pg_catalog;

-- When somebody last had the room open in a tab that they were not looking at.
alter table public.rooms add column kept_at timestamptz not null default now();

-- Says that the caller still has the room open. It does not make them "here".
create function public.keep_room(p_code text) returns void
language sql security definer set search_path = '' as $$
  update public.rooms r set kept_at = now()
  where r.code = p_code and exists (select 1 from public.room_players p
    where p.room_id = r.id and p.user_id = auth.uid());
$$;
revoke all on function public.keep_room(text) from public, anon;
grant execute on function public.keep_room(text) to authenticated;

-- Friends who read a book together leave the room for days. It waits for them
-- until their reading time is over.
create function private.sweep_rooms() returns void
language sql security definer set search_path = '' as $$
  delete from public.rooms r
  where r.kept_at < now() - interval '5 minutes'
    and not exists (select 1 from public.room_players p
      where p.room_id = r.id and p.seen_at > now() - interval '5 minutes')
    and not (r.game = 'book' and r.status = 'waiting' and exists (select 1 from public.quizzes q
      where q.room_id = r.id and q.read_by > now()));
$$;
revoke all on function private.sweep_rooms() from public;

select cron.schedule('empty-rooms', '* * * * *', 'select private.sweep_rooms()');
-- The timer writes a line each time. A day of them is plenty.
select cron.schedule('old-timer-lines', '0 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '1 day'$$);

commit;
