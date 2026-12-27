-- Book Hunt, naming the books: type them or say them. One book per round, and
-- the faster it comes, the more points it earns.

begin;

alter table public.rooms add column voice boolean not null default false;

-- How long after the end an answer still counts. Speech takes a moment to
-- become text, so it gets a little longer.
create function private.grace(p_voice boolean) returns interval
language sql immutable set search_path = '' as $$
  select case when p_voice then interval '2.5 seconds' else interval '1 second' end;
$$;

-- A title somewhere in what someone said: "um, Animal Farm by George Orwell".
-- The longest title wins, but each wrong letter counts against it.
create function private.hear_title(p_author text, p_said text) returns integer
language sql stable set search_path = '' as $$
  with words as (
    select regexp_split_to_array(btrim(p_said), '\s+') as w
  ), parts as materialized (
    select distinct private.book_key(array_to_string(w[a:b], ' ')) as said
    from words, generate_series(1, least(cardinality(w), 20)) a,
      generate_series(a, least(cardinality(w), a + 11)) b
  )
  select coalesce(private.find_title(p_author, p_said), (
    select t.id
    from private.scribble_titles t, unnest(t.keys) k, parts p,
      lateral (select extensions.levenshtein(p.said, k) as wrong) d
    where t.author = p_author and p.said <> ''
      and d.wrong <= case when length(k) < 5 then 0 when length(k) < 9 then 1
        when length(k) < 15 then 2 else 3 end
    order by length(k) - 3 * d.wrong desc, t.id
    limit 1));
$$;

-- The new choice has a default, so calls without it keep working.
drop function public.start_scribble(text, integer, boolean);
create function public.start_scribble(
  p_code text, p_seconds integer, p_typing boolean, p_voice boolean default false
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  -- With voice, everyone turns on a microphone first.
  lead constant interval := case when p_voice then interval '10 seconds' else interval '4 seconds' end;
  pause constant interval := '7 seconds';
  play constant interval := make_interval(secs => p_seconds);
begin
  select * into room from public.rooms where code = p_code and game = 'scribble' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;

  delete from public.rounds where room_id = room.id;
  insert into public.rounds (room_id, number, author, starts_at, ends_at, choices)
    select room.id, n, slug,
      now() + lead + (n - 1) * (play + pause),
      now() + lead + (n - 1) * (play + pause) + play,
      case when not (p_typing or p_voice) then private.scribble_choices(slug) end
    from (select slug, row_number() over (order by random()) as n
          from private.scribble_authors) picked
    where n <= 5;
  update public.rooms set status = 'playing', seconds = p_seconds,
      typing = p_typing or p_voice, voice = p_voice
    where id = room.id;
  return 'ok';
end;
$$;

create or replace function public.answer_scribble(p_code text, p_round integer, p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  round public.rounds;
  room public.rooms;
  said constant text := left(btrim(p_text), 80);
  found_title integer;
  earned integer;
  early interval;
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  -- One answer at a time, so nobody gets two books and the last one is noticed.
  select n.* into round from public.rounds n
    where n.room_id = room.id and n.number = p_round for update;
  if not found or now() < round.starts_at or now() > round.ends_at + private.grace(room.voice) then
    return 'late';
  end if;
  if said = '' or (select count(*) from public.answers
      where room_id = round.room_id and number = p_round and user_id = auth.uid()) >= 40 then
    return 'wrong';
  end if;
  if round.choices is null then
    if exists (select 1 from public.answers where room_id = room.id
        and number = p_round and user_id = auth.uid() and title_id is not null) then
      return 'again';
    end if;
    found_title := case when room.voice then private.hear_title(round.author, said)
      else private.find_title(round.author, said) end;
  elsif said = any(round.choices) then
    select id into found_title from private.scribble_titles
      where author = round.author and title = said;
  else
    return 'wrong';
  end if;
  earned := case
    -- One book is all they get, so speed is worth more here.
    when found_title is not null then 10 + greatest(0, ceil(case when round.choices is null then 30 else 5 end
      * extract(epoch from round.ends_at - now()) / extract(epoch from round.ends_at - round.starts_at)))::integer
    -- A wrong pick costs 5, or tapping every book would win.
    when round.choices is not null then -5
    else 0 end * case when p_round = 5 then 2 else 1 end;
  insert into public.answers (room_id, number, user_id, text, title_id, points)
    values (round.room_id, p_round, auth.uid(), said, found_title, earned)
    on conflict do nothing;
  if not found then return 'again'; end if;

  -- Everyone who is here has a book: show the answers a second from now.
  if round.choices is null and found_title is not null and not exists (
      select 1 from public.room_players p
      where p.room_id = room.id
        and (p.user_id = auth.uid() or p.seen_at > now() - interval '20 seconds')
        and not exists (select 1 from public.answers a where a.room_id = room.id
          and a.number = p_round and a.user_id = p.user_id and a.title_id is not null)) then
    early := round.ends_at + private.grace(room.voice) - now() - interval '1 second';
    if early > interval '0' then
      update public.rounds set ends_at = ends_at - early,
          starts_at = case when number > p_round then starts_at - early else starts_at end
        where room_id = room.id and number >= p_round;
    end if;
  end if;
  return case when found_title is null then 'wrong' else 'right' end;
end;
$$;

create or replace function private.scribble_round(p_room uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  round public.rounds;
  phase text;
  next_at timestamptz;
  grace constant interval := private.grace((select voice from public.rooms where id = p_room));
begin
  select * into round from public.rounds
    where room_id = p_room and starts_at <= now() order by number desc limit 1;
  if not found then
    select * into round from public.rounds where room_id = p_room and number = 1;
    phase := 'ready';
    next_at := round.starts_at;
  elsif now() <= round.ends_at + grace then
    phase := 'play';
    next_at := round.ends_at + grace;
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
  state jsonb;
  room public.rooms;
  debate jsonb;
begin
  perform private.advance_debate(p_code);
  state := private.room_base(p_code);
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  if room.game = 'topic' then
    if room.status <> 'waiting' then debate := private.debate_state(room.id); end if;
    state := state || jsonb_build_object('round', null, 'players', (
      select jsonb_agg(p || jsonb_build_object('score',
        coalesce((debate->'verdict'->(p->>'id')->>'total')::integer, 0)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)));
  end if;
  return state || jsonb_build_object('debate', debate, 'voice', room.voice,
    -- The caller's best score in this game. Null for guests.
    'best', case when room.status = 'finished' then (
      select jsonb_build_object('score', max(s.score), 'fresh',
        coalesce(max(s.score) filter (where g.id = room.last_game), 0)
          > coalesce(max(s.score) filter (where g.id <> room.last_game), 0))
      from public.battle_scores s join public.battle_games g on g.id = s.game_id
      where s.user_id = auth.uid() and g.game = room.game and g.typing = room.typing
      having count(*) > 0) end);
end;
$$;

revoke all on function private.grace(boolean), private.hear_title(text, text) from public;
revoke all on function public.start_scribble(text, integer, boolean, boolean) from public, anon;
grant execute on function public.start_scribble(text, integer, boolean, boolean) to authenticated;

commit;
