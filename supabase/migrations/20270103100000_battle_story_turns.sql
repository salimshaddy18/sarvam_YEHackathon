-- Sneaky Story, clearer: everyone reads the rules and says when they are ready,
-- and there is a new secret word in every turn, chosen to fit the story.
-- Also: the host can choose another game for the room, between two games.
-- Run after 20270101090000_battle_story.sql. It can be run more than once.

begin;

alter table public.stories add column if not exists readies uuid[] not null default '{}';
alter table public.stories drop constraint if exists stories_phase_check;
alter table public.stories add constraint stories_phase_check
  check (phase in ('ready', 'next', 'turn', 'settle', 'hear', 'twist', 'guess', 'judge', 'reveal'));

-- A word can still be caught once, but a player now has several.
alter table public.story_catches drop constraint if exists story_catches_room_id_owner_key;
create unique index if not exists story_catches_once_key
  on public.story_catches (room_id, turn) where owner is not null;

-- The secret word of a turn. It starts over if there are fewer words than turns.
create or replace function private.story_word(x public.stories, p_turn integer) returns jsonb
language sql immutable set search_path = '' as $$
  select x.words->((p_turn - 1) % jsonb_array_length(x.words));
$$;

create or replace function private.story_spots(x public.stories, p_turn integer) returns setof integer
language sql stable set search_path = '' as $$
  select (w.n - 1)::integer
  from public.story_parts t, unnest(string_to_array(t.text, ' ')) with ordinality w (word, n)
  where t.room_id = x.room_id and t.turn = p_turn and exists (
    select 1 from jsonb_array_elements_text(private.story_word(x, p_turn)->'keys') k (key)
    where starts_with(private.story_fold(w.word), private.story_fold(k.key)));
$$;

-- A hidden word that nobody caught is 10 points, and so is a catch. The AI adds
-- up to 10 for good storytelling. Alone, the AI counts three times. During the
-- game only the catches are known.
drop function if exists private.story_points(uuid);
create function private.story_points(p_room uuid)
  returns table (user_id uuid, sneak integer, catches integer, ai integer, total integer)
language sql stable set search_path = '' as $$
  select p.id, p.sneak, p.catches, p.ai, p.sneak + p.catches + p.ai
  from (
    select s.id,
      case when x.phase <> 'reveal' then 0 else 10 * (
        select count(*) from generate_subscripts(x.turns, 1) n
        where x.turns[n] = s.id and exists (select 1 from private.story_spots(x, n))
          and not exists (select 1 from public.story_catches c
            where c.room_id = x.room_id and c.turn = n and c.owner is not null))::integer end as sneak,
      10 * (select count(*) from public.story_catches k
        where k.room_id = x.room_id and k.user_id = s.id and k.owner is not null)::integer as catches,
      case when x.phase <> 'reveal' then 0 else
        coalesce((x.verdict->'scores'->>s.id::text)::integer, 0)
          * case when cardinality(x.seats) = 1 then 3 else 1 end end as ai
    from public.stories x cross join unnest(x.seats) s (id)
    where x.room_id = p_room
  ) p;
$$;

create or replace function private.advance_story(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  x public.stories;
  said public.story_parts;
  over boolean;
  before text;
begin
  select y.* into x from public.stories y join public.rooms r on r.id = y.room_id
    where r.code = p_code and r.status = 'playing' for update of y;
  if not found then return; end if;
  loop
    before := x.phase || x.turn;
    over := now() >= x.ends_at;
    case x.phase
      when 'ready' then
        -- Nobody has to hurry through the rules. Whoever has left is not waited for.
        if over or not exists (select 1 from unnest(x.seats) s (id)
            where s.id <> all(x.readies) and private.story_here(x, s.id)) then
          x.phase := 'next'; x.ends_at := now() + interval '8 seconds';
        end if;
      when 'next', 'twist' then
        if over then
          if x.phase = 'twist' then x.turn := x.turn + 1; end if;
          x.phase := 'turn'; x.ends_at := now() + interval '20 seconds';
        end if;
      when 'turn', 'settle' then
        select * into said from public.story_parts t where t.room_id = x.room_id and t.turn = x.turn;
        if coalesce(said.done, false) or not private.story_here(x, x.turns[x.turn])
          or x.phase = 'settle' and over then
          -- Time for the others to read it, and to look for the word.
          x.phase := 'hear';
          x.ends_at := now() + make_interval(secs => case when coalesce(said.text, '') = '' then 4
            else least(12, greatest(6, 4 + length(said.text) / 20.0)) end::double precision);
        elsif over then
          -- The last seconds of speech still have to be written out.
          x.phase := 'settle'; x.ends_at := now() + interval '8 seconds';
        end if;
      when 'hear' then
        if over then
          if x.turn = cardinality(x.turns) / 2 then
            x.phase := 'twist'; x.ends_at := now() + interval '8 seconds';
          elsif x.turn < cardinality(x.turns) then
            x.turn := x.turn + 1;
            x.phase := 'turn'; x.ends_at := now() + interval '20 seconds';
          elsif not exists (select 1 from public.story_parts t
              where t.room_id = x.room_id and t.text <> '') then
            x.verdict := '{}';
            x.phase := 'judge'; x.ends_at := now();
          elsif cardinality(x.seats) = 1 then
            x.phase := 'judge'; x.ends_at := now() + interval '25 seconds';
          else
            x.phase := 'guess'; x.ends_at := now() + interval '20 seconds';
          end if;
        end if;
      when 'guess' then
        -- The last chance to catch someone, while anybody has a try left.
        if over or not exists (select 1 from unnest(x.seats) s (id)
            where private.story_here(x, s.id) and (select count(*) from public.story_catches c
              where c.room_id = x.room_id and c.user_id = s.id and c.owner is null) < 3) then
          x.phase := 'judge'; x.ends_at := now() + interval '25 seconds';
        end if;
      when 'judge' then
        -- If the AI does not answer, the hidden words still count.
        if x.verdict is not null or over or x.tries >= 3 and x.judging_since is null then
          x.verdict := coalesce(x.verdict, '{}');
          x.phase := 'reveal'; x.ends_at := now() + interval '30 seconds';
        end if;
      when 'reveal' then null;
    end case;
    exit when x.phase || x.turn = before;
  end loop;
  update public.stories set turn = x.turn, phase = x.phase, ends_at = x.ends_at, verdict = x.verdict
    where room_id = x.room_id;
  if x.phase = 'reveal' and now() >= x.ends_at then perform private.end_story(x.room_id); end if;
end;
$$;

create or replace function public.start_story(p_key text, p_code text, p_story jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  who uuid[];
begin
  if not private.is_server(p_key) then return 'failed'; end if;
  select * into room from public.rooms where code = p_code and game = 'story' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  select array_agg(p.user_id order by random()) into who
    from public.room_players p where p.room_id = room.id;
  delete from public.stories where room_id = room.id;
  insert into public.stories (room_id, opening, twist, words, seats, turns, ends_at)
    select room.id, p_story->'opening', p_story->'twist', p_story->'words', who,
      array_agg(s.id order by lap, s.n), now() + interval '60 seconds'
    -- Six to ten turns, whatever the size of the group. Alone, four.
    from generate_series(1, case cardinality(who)
      when 1 then 4 when 2 then 4 when 3 then 3 when 4 then 2 when 5 then 2 else 1 end) lap,
      unnest(who) with ordinality s (id, n);
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

create or replace function public.finish_story(p_code text, p_turn integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Before the game this is the button "I'm ready".
  update public.stories x set readies = x.readies || auth.uid()
    from public.rooms r
    where r.id = x.room_id and r.code = p_code and r.status = 'playing' and x.phase = 'ready'
      and auth.uid() = any(x.seats) and auth.uid() <> all(x.readies);
  insert into public.story_parts (room_id, turn, done)
    select x.room_id, p_turn, true
    from public.stories x join public.rooms r on r.id = x.room_id and r.status = 'playing'
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and x.turn = p_turn and x.phase in ('turn', 'settle')
      and x.turns[p_turn] = auth.uid()
    on conflict (room_id, turn) do update set done = true;
  perform private.advance_story(p_code);
end;
$$;

create or replace function public.catch_story(p_code text, p_turn integer, p_spot integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  x public.stories;
  owner_id uuid;
  hit boolean;
begin
  perform private.advance_story(p_code);
  select y.* into x from public.stories y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' and auth.uid() = any(y.seats) for update of y;
  -- A part can be caught once everyone can read it.
  if not found or x.phase in ('judge', 'reveal') or p_turn > x.turn or p_turn < 1
    or p_turn = x.turn and x.phase in ('ready', 'next', 'turn', 'settle') then
    return 'late';
  end if;
  owner_id := x.turns[p_turn];
  if owner_id = auth.uid() or not exists (select 1 from public.story_parts t
      where t.room_id = x.room_id and t.turn = p_turn and p_spot >= 0
        and p_spot < cardinality(string_to_array(t.text, ' ')))
    or (select count(*) from public.story_catches c where c.room_id = x.room_id
      and c.user_id = auth.uid() and c.owner is null) >= 3 then
    return 'late';
  end if;
  if exists (select 1 from public.story_catches c where c.room_id = x.room_id
    and c.turn = p_turn
    and (c.owner is not null or c.user_id = auth.uid() and c.spot = p_spot)) then
    return 'again';
  end if;
  hit := p_spot in (select private.story_spots(x, p_turn));
  insert into public.story_catches (room_id, user_id, turn, spot, owner)
    values (x.room_id, auth.uid(), p_turn, p_spot, case when hit then owner_id end);
  perform private.advance_story(p_code);
  return case when hit then 'right' else 'wrong' end;
end;
$$;

create or replace function private.story_state(p_room uuid, p_over boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'turn', x.turn,
    'turns', to_jsonb(x.turns),
    'phase', x.phase,
    'changesAt', floor(extract(epoch from x.ends_at) * 1000),
    'ready', private.may_judge_story(x),
    'opening', x.opening,
    'twistAfter', cardinality(x.turns) / 2,
    'twist', case when x.turn > cardinality(x.turns) / 2 or x.phase = 'twist' then x.twist end,
    'readies', to_jsonb(x.readies),
    -- The word of your turn now, or else of your next one.
    'word', private.story_word(x, mine.n) - 'keys',
    'used', exists (select 1 from private.story_spots(x, mine.n)),
    'tries', 3 - (select count(*) from public.story_catches c
      where c.room_id = x.room_id and c.user_id = auth.uid() and c.owner is null),
    'parts', coalesce((select jsonb_agg(jsonb_build_object('turn', t.turn, 'by', x.turns[t.turn],
        'text', t.text) order by t.turn)
      from public.story_parts t where t.room_id = x.room_id
        and (t.turn < x.turn or x.phase not in ('ready', 'next', 'turn', 'settle')
          or x.turns[t.turn] = auth.uid())), '[]'),
    -- Every right catch, and your own wrong ones.
    'catches', coalesce((select jsonb_agg(jsonb_build_object('by', c.user_id, 'turn', c.turn,
        'spot', c.spot, 'right', c.owner is not null))
      from public.story_catches c where c.room_id = x.room_id
        and (c.owner is not null or c.user_id = auth.uid())), '[]'),
    'spots', case when x.phase = 'reveal' then coalesce((
      select jsonb_agg(jsonb_build_object('turn', n, 'spot', s))
      from generate_subscripts(x.turns, 1) n, private.story_spots(x, n) s), '[]') else '[]' end,
    'results', case when x.phase = 'reveal' then (
      select jsonb_agg(jsonb_build_object('by', q.user_id, 'sneak', q.sneak, 'catches', q.catches,
          'ai', q.ai, 'total', q.total,
          -- One word for each turn, and what became of it.
          'words', (select jsonb_agg(private.story_word(x, n) - 'keys' || jsonb_build_object(
                'used', exists (select 1 from private.story_spots(x, n)),
                'caughtBy', (select c.user_id from public.story_catches c
                  where c.room_id = x.room_id and c.turn = n and c.owner is not null)) order by n)
              from generate_subscripts(x.turns, 1) n where x.turns[n] = q.user_id))
        order by q.total desc, array_position(x.seats, q.user_id))
      from private.story_points(x.room_id) q
      join public.room_players p on p.room_id = x.room_id and p.user_id = q.user_id) else '[]' end,
    'title', x.verdict->'title',
    'review', x.verdict->'review')
  from public.stories x
  left join lateral (select min(n) as n from generate_subscripts(x.turns, 1) n
    where x.turns[n] = auth.uid() and (n > x.turn
      or n = x.turn and x.phase in ('ready', 'next', 'turn', 'settle', 'hear'))) mine on true
  where x.room_id = p_room;
$$;

revoke all on function private.story_word(public.stories, integer), private.story_points(uuid) from public;

-- Another game for the same room and the same players. What the last one left
-- behind goes. Its scores are in public.battle_games, and the room keeps its wins.
-- Our server checks that we have the book.
create or replace function public.choose_game(p_key text, p_code text, p_game text, p_book text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if not private.is_server(p_key) or p_game = 'book' and p_book is null then return 'failed'; end if;
  select * into room from public.rooms where code = p_code for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  if room.status = 'waiting' and room.game = p_game and p_game <> 'book' then return 'ok'; end if;
  delete from public.rounds where room_id = room.id;
  delete from public.guess_rounds where room_id = room.id;
  delete from public.debates where room_id = room.id;
  delete from public.parties where room_id = room.id;
  delete from public.stories where room_id = room.id;
  delete from public.quizzes where room_id = room.id;
  if p_game = 'book' then
    insert into public.quizzes (room_id, book) values (room.id, p_book);
  end if;
  update public.rooms set game = p_game, status = 'waiting', again = '{}' where id = room.id;
  return 'ok';
end;
$$;
revoke all on function public.choose_game(text, text, text, text) from public, anon;
grant execute on function public.choose_game(text, text, text, text) to authenticated;

commit;
