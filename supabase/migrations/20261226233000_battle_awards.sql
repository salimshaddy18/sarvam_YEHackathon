-- Achievements in Battle. Each one unlocks an emote, and the server checks it.
-- Run after 20261226220000_battle_rewards.sql.

begin;

-- Which game it was, so Topic Battle and Book with Friends can count too.
alter table public.battle_games add column game text not null default 'scribble';
alter table public.battle_scores add column perfect integer not null default 0;

create or replace function private.save_game(room public.rooms) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.battle_games (id, game, typing, players)
    select room.last_game, room.game, room.typing, count(*)
    from public.room_players where room_id = room.id;
  insert into public.battle_scores (game_id, user_id, score, won, perfect)
    select room.last_game, x.user_id, x.score,
      x.score > 0 and x.score = x.top and x.others > 0, x.perfect
    from (
      select p.user_id, greatest(0, coalesce(sum(s.points), 0)) as score,
        max(greatest(0, coalesce(sum(s.points), 0))) over () as top,
        count(*) over () - 1 as others,
        count(*) filter (where s.perfect) as perfect
      from public.room_players p
      left join private.scribble_results(room.id) s on s.user_id = p.user_id
      where p.room_id = room.id
      group by p.user_id
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- Every achievement, named after its emote: how far this player is, and how far
-- they must get. A new game mode adds its own lines here.
create function private.awards(p_user uuid)
  returns table (emote text, have integer, need integer)
language sql stable set search_path = '' as $$
  with mine as (
    select s.score, s.won, s.perfect, g.typing
    from public.battle_scores s join public.battle_games g on g.id = s.game_id
    where s.user_id = p_user
  )
  select x.emote, least(x.have, x.need)::integer, x.need from (values
    ('ghost', (select count(*) from mine where won), 1),
    ('quill', (select count(*) from mine where won and typing), 1),
    ('boom', (select coalesce(sum(perfect), 0) from mine), 3),
    ('worm', (select count(*) from mine), 10),
    ('dragon', (select coalesce(max(score), 0) from mine), 200),
    ('king', (select count(*) from mine where won), 5)
  ) x (emote, have, need);
$$;

-- Emotes that are not an achievement are open to everyone.
create function private.may_send(p_kind text) returns boolean
language sql stable set search_path = '' as $$
  select not exists (select 1 from private.awards(auth.uid()) a
    where a.emote = p_kind and a.have < a.need);
$$;

create function public.my_awards() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('emote', a.emote, 'have', a.have, 'need', a.need))
  from private.awards(auth.uid()) a;
$$;

alter table public.room_reactions drop constraint room_reactions_kind_check;
alter table public.room_reactions add constraint room_reactions_kind_check check (kind in
  ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose',
   'ghost', 'quill', 'boom', 'worm', 'dragon', 'king'));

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
     'ghost', 'quill', 'boom', 'worm', 'dragon', 'king')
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

-- As before, but an emote like ":king:" must have been earned.
create or replace function public.send_room_message(p_code text, p_text text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  said constant text := left(btrim(p_text), 300);
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found or room.status = 'playing' or said = '' then return false; end if;
  if said ~ '^:\w+:$' and not private.may_send(btrim(said, ':')) then return false; end if;
  if (select count(*) from public.room_messages where room_id = room.id
      and user_id = auth.uid() and created_at > now() - interval '10 seconds') >= 8 then
    return false;
  end if;
  insert into public.room_messages (room_id, user_id, text) values (room.id, auth.uid(), said);
  return true;
end;
$$;

revoke all on function private.awards(uuid), private.may_send(text) from public;
revoke all on function public.my_awards() from public, anon;
grant execute on function public.my_awards() to authenticated;

commit;
