-- The legendary achievements: very hard, and each unlocks an emote. They count
-- games that were already saved. The app asks for them with a function of their
-- own, so an older version of the app keeps working.
-- Run after 20261228090000_battle_finish.sql.

begin;

create function private.legends(p_user uuid)
  returns table (emote text, have integer, need integer)
language sql stable set search_path = '' as $$
  with mine as (
    select s.game_id, s.score, s.won, s.perfect, g.game, g.players, g.played_at,
      (g.played_at at time zone 'Asia/Kolkata')::date as day
    from public.battle_scores s join public.battle_games g on g.id = s.game_id
    where s.user_id = p_user
  ), runs as (
    -- Every game that was not won starts a new part.
    select won, count(*) filter (where not won) over (order by played_at, game_id) as part
    from mine where players > 1
  ), days as (
    -- Days in a row share the same start.
    select day - (row_number() over (order by day))::integer as start
    from (select distinct day from mine) d
  )
  select x.emote, least(x.have, x.need)::integer, x.need from (values
    ('phoenix', (select coalesce(max(n), 0) from
      (select count(*) as n from runs where won group by part) r), 5),
    ('kraken', (select count(*) from mine), 100),
    ('robot', (select count(*) from mine where won), 50),
    ('wizard', (select coalesce(sum(perfect), 0) from mine where game = 'scribble'), 25),
    ('whale', (select coalesce(sum(score), 0) from mine), 10000),
    ('sun', (select coalesce(max(n), 0) from
      (select count(*) as n from days group by start) d), 7)
  ) x (emote, have, need);
$$;

-- As before, but every special emote is closed until it is earned.
create or replace function private.may_send(p_kind text) returns boolean
language sql stable set search_path = '' as $$
  select p_kind <> all (array['ghost', 'quill', 'boom', 'worm', 'dragon', 'king', 'mic', 'sleuth',
      'phoenix', 'kraken', 'robot', 'wizard', 'whale', 'sun'])
    or exists (
      select 1 from private.awards(auth.uid()) a where a.emote = p_kind and a.have >= a.need
      union all
      select 1 from private.legends(auth.uid()) l where l.emote = p_kind and l.have >= l.need);
$$;

create function public.my_legends() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('emote', a.emote, 'have', a.have, 'need', a.need))
  from private.legends(auth.uid()) a;
$$;

alter table public.room_reactions drop constraint room_reactions_kind_check;
alter table public.room_reactions add constraint room_reactions_kind_check check (kind in
  ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose',
   'ghost', 'quill', 'boom', 'worm', 'dragon', 'king', 'mic', 'sleuth',
   'phoenix', 'kraken', 'robot', 'wizard', 'whale', 'sun'));

create or replace function public.send_reaction(p_code text, p_kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  here uuid;
begin
  select r.id into here from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found or p_kind is null or p_kind not in
    ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose',
     'ghost', 'quill', 'boom', 'worm', 'dragon', 'king', 'mic', 'sleuth',
     'phoenix', 'kraken', 'robot', 'wizard', 'whale', 'sun')
    or not private.may_send(p_kind) then
    return false;
  end if;
  if (select count(*) from public.room_reactions x where x.room_id = here
      and x.user_id = auth.uid() and x.created_at > now() - interval '5 seconds') >= 6 then
    return false;
  end if;
  delete from public.room_reactions x
    where x.room_id = here and x.created_at < now() - interval '1 minute';
  insert into public.room_reactions (room_id, user_id, kind)
    values (here, auth.uid(), p_kind);
  return true;
end;
$$;

revoke all on function private.legends(uuid) from public;
revoke all on function public.my_legends() from public, anon;
grant execute on function public.my_legends() to authenticated;

commit;
