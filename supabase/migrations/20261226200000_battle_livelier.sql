-- A livelier Book Hunt. Run after 20261226170000_battle_scribble.sql.
--
-- Being quick earns up to 5 more points, finding all four without a mistake
-- earns 10, the last round counts double, and players see how many books the
-- others have found.

begin;

-- What an answer earned, with the double points of the last round included.
alter table public.answers add column points integer not null default 0;
update public.answers a set points = case
    when a.title_id is not null then 10 when r.choices is null then 0 else -5 end
  from public.rounds r where r.room_id = a.room_id and r.number = a.number;

-- How each player did in each round.
create function private.scribble_results(p_room uuid)
  returns table (user_id uuid, number integer, found integer, perfect boolean, points integer)
language sql stable set search_path = '' as $$
  select x.user_id, x.number, x.found, x.perfect,
    x.points + case when x.perfect then 10 else 0 end * case when x.number = 5 then 2 else 1 end
  from (
    select a.user_id, a.number, count(a.title_id)::integer as found,
      r.choices is not null and count(a.title_id) = 4 and count(*) = 4 as perfect,
      sum(a.points)::integer as points
    from public.answers a
    join public.rounds r on r.room_id = a.room_id and r.number = a.number
    where a.room_id = p_room
    group by a.user_id, a.number, r.choices
  ) x;
$$;

create or replace function public.answer_scribble(p_code text, p_round integer, p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  round public.rounds;
  said constant text := left(btrim(p_text), 80);
  found_title integer;
  earned integer;
begin
  select n.* into round from public.rounds n
    join public.rooms r on r.id = n.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and n.number = p_round;
  if not found or now() < round.starts_at or now() > round.ends_at + interval '1 second' then
    return 'late';
  end if;
  if said = '' or (select count(*) from public.answers
      where room_id = round.room_id and number = p_round and user_id = auth.uid()) >= 40 then
    return 'wrong';
  end if;
  if round.choices is null then
    found_title := private.find_title(round.author, said);
  elsif said = any(round.choices) then
    select id into found_title from private.scribble_titles
      where author = round.author and title = said;
  else
    return 'wrong';
  end if;
  earned := case
    when found_title is not null then 10 + greatest(0, ceil(5 * extract(epoch from round.ends_at - now())
      / extract(epoch from round.ends_at - round.starts_at)))::integer
    -- A wrong pick costs 5, or tapping every book would win.
    when round.choices is not null then -5
    else 0 end * case when p_round = 5 then 2 else 1 end;
  insert into public.answers (room_id, number, user_id, text, title_id, points)
    values (round.room_id, p_round, auth.uid(), said, found_title, earned)
    on conflict do nothing;
  if not found then return 'again'; end if;
  return case when found_title is null then 'wrong' else 'right' end;
end;
$$;

create or replace function private.scribble_round(p_room uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  round public.rounds;
  phase text;
  next_at timestamptz;
begin
  select * into round from public.rounds
    where room_id = p_room and starts_at <= now() order by number desc limit 1;
  if not found then
    select * into round from public.rounds where room_id = p_room and number = 1;
    phase := 'ready';
    next_at := round.starts_at;
  elsif now() <= round.ends_at + interval '1 second' then
    phase := 'play';
    next_at := round.ends_at + interval '1 second';
  else
    phase := 'reveal';
    next_at := round.ends_at + interval '7 seconds';
  end if;

  return jsonb_build_object(
    'number', round.number,
    'of', 5,
    'phase', phase,
    'endsAt', floor(extract(epoch from round.ends_at) * 1000),
    'changesAt', floor(extract(epoch from next_at) * 1000),
    'author', case when phase <> 'ready' then
      (select names from private.scribble_authors where slug = round.author) end,
    'choices', case when phase <> 'ready' then to_jsonb(round.choices) end,
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object('text', a.text, 'right', a.title_id is not null, 'points', a.points) order by a.id)
      from public.answers a
      where a.room_id = p_room and a.number = round.number and a.user_id = auth.uid()
    ), '[]'),
    'named', case when phase = 'reveal' then coalesce((
      select jsonb_agg(jsonb_build_object('title', x.title, 'by', x.by) order by x.first)
      from (select t.title, jsonb_agg(a.user_id order by a.id) as by, min(a.id) as first
            from public.answers a join private.scribble_titles t on t.id = a.title_id
            where a.room_id = p_room and a.number = round.number
            group by t.id, t.title) x
    ), '[]') else '[]' end,
    'missed', case when phase = 'reveal' then coalesce((
      select jsonb_agg(x.title) from (
        select t.title from private.scribble_titles t
        where t.author = round.author
          and (round.choices is null or t.title = any(round.choices))
          and not exists (
          select 1 from public.answers a where a.title_id = t.id
            and a.room_id = p_room and a.number = round.number)
        order by t.id limit 5) x
    ), '[]') else '[]' end
  );
end;
$$;

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  now_round jsonb;
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found then return null; end if;

  update public.room_players set seen_at = now()
    where room_id = room.id and user_id = auth.uid()
      and seen_at < now() - interval '5 seconds';

  -- The last round has been shown, so the game is over.
  if room.status = 'playing' and now() > (
      select max(ends_at) + interval '7 seconds' from public.rounds where room_id = room.id) then
    update public.rooms set status = 'finished' where id = room.id;
    room.status := 'finished';
  end if;

  if room.status = 'playing' then now_round := private.scribble_round(room.id); end if;

  return jsonb_build_object(
    'code', room.code,
    'game', room.game,
    'status', room.status,
    'seconds', room.seconds,
    'typing', room.typing,
    'seats', private.room_seats(room.game),
    'now', floor(extract(epoch from now()) * 1000),
    'round', now_round,
    -- Who the game was about, so the app can offer their books afterwards.
    'authors', case when room.status = 'finished' then coalesce((
      select jsonb_agg(w.names->>'en' order by r.number)
      from public.rounds r join private.scribble_authors w on w.slug = r.author
      where r.room_id = room.id
    ), '[]') else '[]' end,
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id,
        'username', f.username,
        'name', f.display_name,
        'host', p.user_id = room.host,
        'me', p.user_id = auth.uid(),
        'here', p.user_id = auth.uid() or p.seen_at > now() - interval '20 seconds',
        'score', (select greatest(0, coalesce(sum(s.points), 0))
          from private.scribble_results(room.id) s where s.user_id = p.user_id),
        -- This round only. How many, never which ones.
        'found', coalesce(this.found, 0),
        'gained', coalesce(this.points, 0),
        'perfect', coalesce(this.perfect, false)
      ) order by p.joined_at, p.user_id)
      from public.room_players p join public.profiles f on f.id = p.user_id
      left join private.scribble_results(room.id) this
        on this.user_id = p.user_id and this.number = (now_round->>'number')::integer
      where p.room_id = room.id
    ),
    -- Sent whole each time. Ask for new ones only if rooms ever get this busy.
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'text', m.text,
        'me', m.user_id = auth.uid(), 'username', f.username, 'name', f.display_name) order by m.id)
      from (select * from public.room_messages where room_id = room.id
            order by id desc limit 50) m
      join public.profiles f on f.id = m.user_id
    ), '[]')
  );
end;
$$;

-- Replacing a function keeps who may call it. Only the new one needs closing.
revoke all on function private.scribble_results(uuid) from public;

commit;
