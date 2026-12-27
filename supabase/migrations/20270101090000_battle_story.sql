-- The story game: friends build one story, a turn at a time. Everyone hides a
-- secret word in their turns, and the others try to catch it. Halfway comes a
-- twist, and at the end the AI gives the story a title and a review.
-- Run after 20261231090000_battle_party.sql and 20261227183000_battle_guess.sql.

begin;

alter table public.rooms drop constraint rooms_game_check;
alter table public.rooms add constraint rooms_game_check
  check (game in ('scribble', 'topic', 'guess', 'story', 'book'));

create table public.stories (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  -- Both in every language.
  opening jsonb not null,
  twist jsonb not null,
  -- [{"en": "samosa", "hi": …, "keys": ["samosa", "समोस"]}]. One for each seat.
  -- Alone, there is a new one every turn.
  words jsonb not null,
  seats uuid[] not null,
  -- Who speaks in each turn.
  turns uuid[] not null,
  turn integer not null default 1,
  phase text not null default 'ready'
    check (phase in ('ready', 'turn', 'settle', 'hear', 'twist', 'guess', 'judge', 'reveal')),
  ends_at timestamptz not null,
  judging_since timestamptz,
  tries integer not null default 0,
  -- {"scores": {"user id": 7}, "title": {"en": …}, "review": {"en": …}}
  verdict jsonb
);

create table public.story_parts (
  room_id uuid not null references public.stories (room_id) on delete cascade,
  turn integer not null,
  text text not null default '',
  parts integer not null default 0,
  done boolean not null default false,
  language text,
  primary key (room_id, turn)
);

-- Each tap on "Caught you!". `owner` is set when it was right.
create table public.story_catches (
  room_id uuid not null references public.stories (room_id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  turn integer not null,
  spot integer not null,
  owner uuid references public.profiles (id) on delete cascade,
  primary key (room_id, user_id, turn, spot),
  -- A secret word can be caught once.
  unique (room_id, owner)
);
create index story_catches_user_key on public.story_catches (user_id);
create index story_catches_owner_key on public.story_catches (owner);

alter table public.stories enable row level security;
alter table public.story_parts enable row level security;
alter table public.story_catches enable row level security;
revoke all on public.stories, public.story_parts, public.story_catches from anon, authenticated;

-- A word without what may stand before it, and without marks that people and
-- speech to text write in two ways.
create function private.story_fold(p_word text) returns text
language sql immutable set search_path = '' as $$
  select ltrim(regexp_replace(lower(normalize(p_word, NFD)), '[\u0300-\u036f\u093c\u200b-\u200d]', '', 'g'),
    '"''“”‘’«([…।.,!?*-–—');
$$;

-- Where the secret word of this turn stands in what was said, counted from 0.
-- An ending may follow it, so "समोसे" and "samosas" count too.
create function private.story_spots(x public.stories, p_turn integer) returns setof integer
language sql stable set search_path = '' as $$
  select (w.n - 1)::integer
  from public.story_parts t, unnest(string_to_array(t.text, ' ')) with ordinality w (word, n)
  where t.room_id = x.room_id and t.turn = p_turn and exists (
    select 1 from jsonb_array_elements_text(x.words->(case when cardinality(x.seats) = 1 then p_turn
      else array_position(x.seats, x.turns[p_turn]) end - 1)->'keys') k (key)
    where starts_with(private.story_fold(w.word), private.story_fold(k.key)));
$$;

-- A hidden word that nobody caught is 20 points, and a catch is 10. The AI adds
-- up to 10 for good storytelling. Alone, a word is 10 and the AI counts three
-- times. During the game only the catches are known.
create function private.story_points(p_room uuid)
  returns table (user_id uuid, used integer, caught_by uuid, sneak integer, catches integer,
    ai integer, total integer)
language sql stable set search_path = '' as $$
  select p.id, p.used, p.caught_by, p.sneak, p.catches, p.ai, p.sneak + p.catches + p.ai
  from (
    select s.id, u.used, c.user_id as caught_by,
      case when x.phase <> 'reveal' then 0
        when cardinality(x.seats) = 1 then 10 * u.used
        when u.used > 0 and c.user_id is null then 20 else 0 end as sneak,
      10 * (select count(*) from public.story_catches k
        where k.room_id = x.room_id and k.user_id = s.id and k.owner is not null)::integer as catches,
      case when x.phase <> 'reveal' then 0 else
        coalesce((x.verdict->'scores'->>s.id::text)::integer, 0)
          * case when cardinality(x.seats) = 1 then 3 else 1 end end as ai
    from public.stories x cross join unnest(x.seats) s (id)
    cross join lateral (select count(*)::integer as used
      from generate_subscripts(x.turns, 1) n
      where x.turns[n] = s.id and exists (select 1 from private.story_spots(x, n))) u
    left join public.story_catches c on c.room_id = x.room_id and c.owner = s.id
    where x.room_id = p_room
  ) p;
$$;

create function private.story_total(p_room uuid, p_user uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(p.total), 0)::integer from private.story_points(p_room) p where p.user_id = p_user;
$$;

create function private.story_here(x public.stories, p_user uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.room_players p where p.room_id = x.room_id
    and p.user_id = p_user and p.seen_at > now() - interval '20 seconds');
$$;

create function private.may_judge_story(x public.stories) returns boolean
language sql stable set search_path = '' as $$
  select x.phase in ('guess', 'judge') and x.verdict is null and x.tries < 3
    and (x.judging_since is null or x.judging_since < now() - interval '45 seconds');
$$;

-- Ends the game and saves the scores, unless nobody got a single point.
create function private.end_story(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
begin
  update public.rooms set status = 'finished', last_game = gen_random_uuid()
    where id = p_room and status = 'playing' returning * into room;
  if not found or not exists (select 1 from private.story_points(p_room) p where p.total > 0) then
    return;
  end if;
  insert into public.battle_games (id, game, typing, players)
    select room.last_game, room.game, false, count(*)
    from public.room_players where room_id = p_room;
  insert into public.battle_scores (game_id, user_id, score, won)
    select room.last_game, x.user_id, x.score, x.score > 0 and x.score = x.top and x.others > 0
    from (
      select p.user_id, t.score, max(t.score) over () as top, count(*) over () - 1 as others
      from public.room_players p
      cross join lateral (select private.story_total(p_room, p.user_id) as score) t
      where p.room_id = p_room
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- Moves the story on when the time is up, or as soon as the speaker is done.
create function private.advance_story(p_code text) returns void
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
      when 'ready', 'twist' then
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
          x.ends_at := now() + make_interval(secs => case when coalesce(said.text, '') = '' then 3
            else least(12, greatest(6, 4 + length(said.text) / 20.0)) end::double precision);
        elsif over then
          -- The last seconds of speech still have to be written out.
          x.phase := 'settle'; x.ends_at := now() + interval '8 seconds';
        end if;
      when 'hear' then
        if over then
          if x.turn = cardinality(x.turns) / 2 then
            x.phase := 'twist'; x.ends_at := now() + interval '6 seconds';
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
            x.phase := 'guess'; x.ends_at := now() + interval '15 seconds';
          end if;
        end if;
      when 'guess' then
        -- The last chance to catch someone, while anybody has a try left.
        if over or not exists (select 1 from unnest(x.seats) s (id)
            where private.story_here(x, s.id) and (select count(*) from public.story_catches c
              where c.room_id = x.room_id and c.user_id = s.id and c.owner is null) < 2) then
          x.phase := 'judge'; x.ends_at := now() + interval '25 seconds';
        end if;
      when 'judge' then
        -- If the AI does not answer, the hidden words still count.
        if x.verdict is not null or over or x.tries >= 3 and x.judging_since is null then
          x.verdict := coalesce(x.verdict, '{}');
          x.phase := 'reveal'; x.ends_at := now() + interval '20 seconds';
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

-- p_story: {"opening": {…}, "twist": {…}, "words": [eight of them]}
create function public.start_story(p_key text, p_code text, p_story jsonb) returns text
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
      array_agg(s.id order by lap, s.n), now() + interval '16 seconds'
    -- Six to eight turns, whatever the size of the group. Alone, four.
    from generate_series(1, case cardinality(who)
      when 1 then 4 when 2 then 3 when 3 then 2 when 4 then 2 else 1 end) lap,
      unnest(who) with ordinality s (id, n);
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- Adds to the story. Only the player whose turn it is. Returns whether it counted.
create function public.say_story(p_key text, p_code text, p_turn integer, p_text text,
  p_typed boolean, p_language text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  x public.stories;
  -- One space between words, so everyone counts them the same way.
  words text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  if not private.is_server(p_key) or words = '' then return false; end if;
  perform private.advance_story(p_code);
  select y.* into x from public.stories y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' for update of y;
  if not found or x.turn <> p_turn or x.turns[p_turn] <> auth.uid() then return false; end if;
  -- Speech may arrive a little late, because it has to be written out first.
  if not (x.phase = 'turn'
    or x.phase = 'settle' and (not p_typed or now() < x.ends_at - interval '5 seconds')) then
    return false;
  end if;
  insert into public.story_parts as s (room_id, turn, text, parts, language)
    values (x.room_id, p_turn, btrim(left(words, 600)), 1, left(p_language, 5))
    on conflict (room_id, turn) do update
      set text = btrim(left(btrim(s.text || ' ' || excluded.text), 600)), parts = s.parts + 1
      where s.parts < 3 and not s.done;
  return found;
end;
$$;

-- The speaker has nothing more to say.
create function public.finish_story(p_code text, p_turn integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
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

-- "Caught you!" on one word. Two wrong ones and you are out of tries. Returns
-- 'right', 'wrong', 'late', or 'again' for a word that was caught or tried before.
create function public.catch_story(p_code text, p_turn integer, p_spot integer) returns text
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
    or p_turn = x.turn and x.phase in ('ready', 'turn', 'settle') then
    return 'late';
  end if;
  owner_id := x.turns[p_turn];
  if owner_id = auth.uid() or not exists (select 1 from public.story_parts t
      where t.room_id = x.room_id and t.turn = p_turn and p_spot >= 0
        and p_spot < cardinality(string_to_array(t.text, ' ')))
    or (select count(*) from public.story_catches c where c.room_id = x.room_id
      and c.user_id = auth.uid() and c.owner is null) >= 2 then
    return 'late';
  end if;
  if exists (select 1 from public.story_catches c where c.room_id = x.room_id
    and (c.owner = owner_id or c.user_id = auth.uid() and c.turn = p_turn and c.spot = p_spot)) then
    return 'again';
  end if;
  hit := p_spot in (select private.story_spots(x, p_turn));
  insert into public.story_catches (room_id, user_id, turn, spot, owner)
    values (x.room_id, auth.uid(), p_turn, p_spot, case when hit then owner_id end);
  perform private.advance_story(p_code);
  return case when hit then 'right' else 'wrong' end;
end;
$$;

-- Hands the story to our server for the review, once. Null when there is
-- nothing to do, or another request is already on it.
create function public.claim_story(p_key text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  x public.stories;
begin
  if not private.is_server(p_key) then return null; end if;
  perform private.advance_story(p_code);
  select y.* into x from public.stories y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' for update of y;
  if not found or not private.may_judge_story(x) then return null; end if;
  update public.stories set judging_since = now(), tries = tries + 1 where room_id = x.room_id;
  return jsonb_build_object(
    'opening', x.opening->>'en', 'twist', x.twist->>'en',
    'twistAfter', cardinality(x.turns) / 2,
    'parts', (select jsonb_agg(jsonb_build_object('turn', t.turn, 'by', x.turns[t.turn],
        'text', t.text, 'language', t.language) order by t.turn)
      from public.story_parts t where t.room_id = x.room_id and t.text <> ''));
end;
$$;

-- Saves the review and the points. Null means it failed: it may be asked again.
create function public.save_story(p_key text, p_code text, p_verdict jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_server(p_key) then return false; end if;
  update public.stories x set judging_since = null, verdict = p_verdict
    from public.rooms r join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.id = x.room_id and r.code = p_code and r.status = 'playing'
      and x.judging_since is not null and x.phase in ('guess', 'judge') and x.verdict is null;
  if not found then return false; end if;
  perform private.advance_story(p_code);
  return true;
end;
$$;

-- What a player may see. Secret words stay secret until they are caught, or
-- until the reveal.
create function private.story_state(p_room uuid, p_over boolean) returns jsonb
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
    'word', (x.words->(case when cardinality(x.seats) = 1 then x.turn
      else array_position(x.seats, auth.uid()) end - 1)) - 'keys',
    -- Whether your own word is in the story by now. Alone, in this turn.
    'used', exists (select 1 from generate_subscripts(x.turns, 1) n
      where x.turns[n] = auth.uid() and (cardinality(x.seats) > 1 or n = x.turn)
        and exists (select 1 from private.story_spots(x, n))),
    'tries', 2 - (select count(*) from public.story_catches c
      where c.room_id = x.room_id and c.user_id = auth.uid() and c.owner is null),
    'parts', coalesce((select jsonb_agg(jsonb_build_object('turn', t.turn, 'by', x.turns[t.turn],
        'text', t.text) order by t.turn)
      from public.story_parts t where t.room_id = x.room_id
        and (t.turn < x.turn or x.phase not in ('ready', 'turn', 'settle')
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
      select jsonb_agg(jsonb_build_object('by', q.user_id, 'used', q.used, 'caughtBy', q.caught_by,
          'sneak', q.sneak, 'catches', q.catches, 'ai', q.ai, 'total', q.total,
          'words', case when cardinality(x.seats) = 1 then (
              select jsonb_agg(w - 'keys' order by n)
              from jsonb_array_elements(x.words) with ordinality e (w, n) where n <= cardinality(x.turns))
            else jsonb_build_array((x.words->(array_position(x.seats, q.user_id) - 1)) - 'keys') end)
        order by q.total desc, array_position(x.seats, q.user_id))
      from private.story_points(x.room_id) q
      join public.room_players p on p.room_id = x.room_id and p.user_id = q.user_id) else '[]' end,
    'title', x.verdict->'title',
    'review', x.verdict->'review')
  from public.stories x where x.room_id = p_room;
$$;

-- As before, with the story game.
create or replace function private.count_win() returns trigger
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
        when 'topic' then coalesce((select (d.verdict->p.user_id::text->>'total')::integer
          from public.debates d where d.room_id = new.id), private.party_total(new.id, p.user_id))
        when 'story' then private.story_total(new.id, p.user_id)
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

create or replace function public.rematch(p_code text, p_key text default null, p_topic jsonb default null)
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
  if room.status <> 'finished' or room.game not in ('scribble', 'topic', 'guess', 'story') then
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
  if room.game in ('topic', 'story') and p_topic is null then return room.game; end if;

  -- Only a host may start a game, so the last one to tap is host for a moment.
  update public.rooms set host = auth.uid() where id = room.id;
  result := case room.game
    when 'topic' then public.start_topic(p_key, p_code, p_topic)
    when 'guess' then public.start_guess(p_code)
    when 'story' then public.start_story(p_key, p_code, p_topic)
    else public.start_scribble(p_code, room.seconds, room.typing, room.voice)
  end;
  update public.rooms set host = room.host where id = room.id;
  return result;
end;
$$;

create or replace function public.my_battles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- Nobody to beat alone, so those games only count for the best score.
    'played', count(*) filter (where g.players > 1),
    'won', count(*) filter (where s.won),
    'pick', max(s.score) filter (where g.game = 'scribble' and not g.typing),
    'type', max(s.score) filter (where g.game = 'scribble' and g.typing),
    'topic', max(s.score) filter (where g.game = 'topic'),
    'guess', max(s.score) filter (where g.game = 'guess'),
    'story', max(s.score) filter (where g.game = 'story'),
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('username', f.username, 'name', f.display_name,
        'mine', x.mine, 'theirs', x.theirs) order by x.latest desc)
      from (
        select b.user_id, count(*) filter (where a.score > b.score) as mine,
          count(*) filter (where b.score > a.score) as theirs, max(w.played_at) as latest
        from public.battle_scores a
        join public.battle_scores b on b.game_id = a.game_id and b.user_id <> a.user_id
        join public.battle_games w on w.id = a.game_id
        where a.user_id = auth.uid()
        group by b.user_id order by latest desc limit 5
      ) x join public.profiles f on f.id = x.user_id
    ), '[]'))
  from public.battle_scores s join public.battle_games g on g.id = s.game_id
  where s.user_id = auth.uid()
  having exists (select 1 from auth.users u
    where u.id = auth.uid() and not coalesce(u.is_anonymous, false));
$$;

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb;
  room public.rooms;
  party jsonb;
  story jsonb;
begin
  perform private.advance_party(p_code);
  perform private.advance_story(p_code);
  state := private.room_live(p_code);
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  if room.game = 'topic' and room.status <> 'waiting' then
    party := private.party_state(room.id, room.status = 'finished');
  end if;
  if room.game = 'story' then
    state := state || '{"round": null}';
    if room.status <> 'waiting' then
      story := private.story_state(room.id, room.status = 'finished');
    end if;
  end if;
  return state || jsonb_build_object('party', party, 'story', story, 'players', (
    select jsonb_agg(p || jsonb_build_object(
      'again', (p->>'id')::uuid = any(room.again),
      'wins', coalesce((room.wins->>(p->>'id'))::integer, 0))
      || case when story is not null then jsonb_build_object(
        'score', private.story_total(room.id, (p->>'id')::uuid),
        'gained', case when story->>'phase' = 'reveal'
          then private.story_total(room.id, (p->>'id')::uuid) else 0 end)
      when party is null then '{}' else jsonb_build_object(
        'score', private.party_total(room.id, (p->>'id')::uuid),
        'gained', coalesce((select q.total from private.party_points(room.id) q
          where q.user_id = (p->>'id')::uuid and q.number = (party->>'number')::integer), 0)) end
      order by n)
    from jsonb_array_elements(state->'players') with ordinality x (p, n)));
end;
$$;

revoke all on function private.story_fold(text), private.story_spots(public.stories, integer),
  private.story_points(uuid), private.story_total(uuid, uuid),
  private.story_here(public.stories, uuid), private.may_judge_story(public.stories),
  private.end_story(uuid), private.advance_story(text), private.story_state(uuid, boolean) from public;
revoke all on function public.start_story(text, text, jsonb),
  public.say_story(text, text, integer, text, boolean, text), public.finish_story(text, integer),
  public.catch_story(text, integer, integer), public.claim_story(text, text),
  public.save_story(text, text, jsonb) from public, anon;
grant execute on function public.start_story(text, text, jsonb),
  public.say_story(text, text, integer, text, boolean, text), public.finish_story(text, integer),
  public.catch_story(text, integer, integer), public.claim_story(text, text),
  public.save_story(text, text, jsonb) to authenticated;

commit;
