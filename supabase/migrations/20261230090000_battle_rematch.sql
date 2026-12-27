-- Rematch in one tap: once everyone who is here has tapped, the same game
-- starts again. The room keeps count of who won how many.
-- Run after 20261228090000_battle_finish.sql.

begin;

-- Both are on the room, not on its players. A game can end on several screens
-- at once, and changing each other's rows could make them wait forever.
alter table public.rooms
  -- Who has asked for a rematch since the last game.
  add column again uuid[] not null default '{}',
  -- Games won in this room: {"user id": 2}. A draw counts for nobody.
  add column wins jsonb not null default '{}';

create function private.count_win() returns trigger
language plpgsql set search_path = '' as $$
declare
  winner uuid;
begin
  if new.status = 'playing' then
    new.again := '{}';
  elsif new.status = 'finished' then
    select x.user_id into winner from (
      select p.user_id, s.score, count(*) over () as players,
        rank() over (order by s.score desc) as place, count(*) over (partition by s.score) as same
      from public.room_players p
      cross join lateral (select case new.game
        when 'topic' then (select (d.verdict->p.user_id::text->>'total')::integer
          from public.debates d where d.room_id = new.id)
        when 'guess' then (select sum(g.points)
          from private.guess_results(new.id) g where g.user_id = p.user_id)
        else (select sum(r.points)
          from private.scribble_results(new.id) r where r.user_id = p.user_id)
        end as total) t
      cross join lateral (select greatest(0, coalesce(t.total, 0)) as score) s
      where p.room_id = new.id
    ) x where x.place = 1 and x.same = 1 and x.score > 0 and x.players > 1;
    if winner is not null then
      new.wins := new.wins || jsonb_build_object(winner,
        coalesce((new.wins->>winner::text)::integer, 0) + 1);
    end if;
  end if;
  return new;
end;
$$;
create trigger count_win before update of status on public.rooms
  for each row when (old.status is distinct from new.status)
  execute function private.count_win();

-- Returns 'waiting' until everyone who is here has asked. For a Topic Battle it
-- then returns 'topic', and the server asks again with a question from the AI.
create function public.rematch(p_code text, p_key text default null, p_topic jsonb default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  result text;
begin
  select r.* into room from public.rooms r
    where r.code = p_code and exists (select 1 from public.room_players p
      where p.room_id = r.id and p.user_id = auth.uid())
    for update;
  if not found then return 'noRoom'; end if;
  -- Someone else was faster.
  if room.status = 'playing' then return 'ok'; end if;
  if room.status <> 'finished' or room.game not in ('scribble', 'topic', 'guess') then
    return 'failed';
  end if;

  if auth.uid() <> all(room.again) then
    update public.rooms set again = again || auth.uid() where id = room.id returning * into room;
  end if;
  if exists (select 1 from public.room_players p where p.room_id = room.id
        and p.user_id <> all(room.again) and p.seen_at > now() - interval '20 seconds')
    -- If the others have closed the room, wait for them. Alone, just play.
    or (select count(*) > 1 and count(*) filter (where p.user_id = any(room.again)) < 2
        from public.room_players p where p.room_id = room.id) then
    return 'waiting';
  end if;
  if room.game = 'topic' and p_topic is null then return 'topic'; end if;

  -- Only a host may start a game, so the last one to tap is host for a moment.
  update public.rooms set host = auth.uid() where id = room.id;
  result := case room.game
    when 'topic' then public.start_topic(p_key, p_code, p_topic)
    when 'guess' then public.start_guess(p_code)
    else public.start_scribble(p_code, room.seconds, room.typing, room.voice)
  end;
  update public.rooms set host = room.host where id = room.id;
  return result;
end;
$$;

-- The room as before, with who wants a rematch and how many games each has won.
alter function public.room_state(text) rename to room_live;
alter function public.room_live(text) set schema private;
create function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb := private.room_live(p_code);
  room public.rooms;
begin
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  return state || jsonb_build_object('players', (
    select jsonb_agg(p || jsonb_build_object(
      'again', (p->>'id')::uuid = any(room.again),
      'wins', coalesce((room.wins->>(p->>'id'))::integer, 0)) order by n)
    from jsonb_array_elements(state->'players') with ordinality x (p, n)));
end;
$$;

revoke all on function private.count_win(), private.room_live(text) from public, anon, authenticated;
revoke all on function public.rematch(text, text, jsonb), public.room_state(text) from public, anon;
grant execute on function public.rematch(text, text, jsonb), public.room_state(text) to authenticated;

commit;
