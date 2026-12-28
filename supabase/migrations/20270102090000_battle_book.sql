-- Book with Friends: a group has four days to read a book. Then come eight
-- questions about it, and one round of Topic Battle about the same book.
-- Run after 20270101090000_battle_story.sql.

begin;

create table public.quizzes (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  read_by timestamptz not null default now() + interval '4 days',
  seats uuid[] not null default '{}',
  -- From lib/battle/quiz.ts:
  -- [{"kind": "fact", "text": {"en": …}, "options": [{"en": …}, …], "answer": 2}]
  questions jsonb not null default '[]',
  -- The rounds for public.parties, for when the questions are over.
  final jsonb,
  number integer not null default 1,
  phase text not null default 'ready' check (phase in ('ready', 'ask', 'show', 'done')),
  ends_at timestamptz not null default now()
);

create table public.quiz_picks (
  room_id uuid not null references public.quizzes (room_id) on delete cascade,
  number integer not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  choice integer not null check (choice between 0 and 3),
  points integer not null,
  primary key (room_id, number, user_id)
);
create index quiz_picks_user_key on public.quiz_picks (user_id);

alter table public.quizzes enable row level security;
alter table public.quiz_picks enable row level security;
revoke all on public.quizzes, public.quiz_picks from anon, authenticated;

-- Opens a room for reading one book. Our server checks that we have the book.
create function public.create_book_room(p_key text, p_book text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_code text;
begin
  if not private.is_server(p_key) then return null; end if;
  new_code := public.create_room('book');
  insert into public.quizzes (room_id, book)
    select r.id, p_book from public.rooms r where r.code = new_code;
  return new_code;
end;
$$;

-- p_quiz: {"questions": [eight of them], "final": [one round for public.parties]}
-- The host can start at any time. Once the reading time is over, anyone can.
create function public.start_quiz(p_key text, p_code text, p_quiz jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  x public.quizzes;
begin
  if not private.is_server(p_key) then return 'failed'; end if;
  select r.* into room from public.rooms r where r.code = p_code and r.game = 'book'
    and exists (select 1 from public.room_players p
      where p.room_id = r.id and p.user_id = auth.uid()) for update;
  if not found then return 'noRoom'; end if;
  select * into x from public.quizzes q where q.room_id = room.id;
  if not found then return 'failed'; end if;
  if room.host is distinct from auth.uid() and now() < x.read_by then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  delete from public.parties where room_id = room.id;
  delete from public.quiz_picks where room_id = room.id;
  update public.quizzes set questions = p_quiz->'questions', final = p_quiz->'final',
      number = 1, phase = 'ready', ends_at = now() + interval '8 seconds',
      seats = (select array_agg(p.user_id order by p.joined_at, p.user_id)
        from public.room_players p where p.room_id = room.id)
    where room_id = room.id;
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- Moves on when the time is up, or as soon as everyone here has answered.
create function private.advance_quiz(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  x public.quizzes;
  before text;
  over boolean;
begin
  select q.* into x from public.quizzes q join public.rooms r on r.id = q.room_id
    where r.code = p_code and r.status = 'playing' and q.phase <> 'done' for update of q;
  if not found then return; end if;
  loop
    before := x.phase || x.number;
    over := now() >= x.ends_at;
    case x.phase
      when 'ready' then
        if over then x.phase := 'ask'; x.ends_at := now() + interval '15 seconds'; end if;
      when 'ask' then
        if over or not exists (select 1 from public.room_players p where p.room_id = x.room_id
            and p.user_id = any(x.seats) and p.seen_at > now() - interval '20 seconds'
            and not exists (select 1 from public.quiz_picks k where k.room_id = x.room_id
              and k.number = x.number and k.user_id = p.user_id)) then
          x.phase := 'show'; x.ends_at := now() + interval '5 seconds';
        end if;
      when 'show' then
        if over and x.number < jsonb_array_length(x.questions) then
          x.number := x.number + 1; x.phase := 'ask'; x.ends_at := now() + interval '15 seconds';
        elsif over then
          x.phase := 'done';
          insert into public.parties (room_id, rounds, seats, ends_at)
            -- Time to turn on a microphone.
            values (x.room_id, x.final, x.seats, now() + interval '14 seconds')
            on conflict (room_id) do nothing;
        end if;
      when 'done' then null;
    end case;
    exit when x.phase || x.number = before;
  end loop;
  update public.quizzes set number = x.number, phase = x.phase, ends_at = x.ends_at
    where room_id = x.room_id;
end;
$$;

-- One tap on an answer. 10 points if it is right, and up to 5 for being fast.
-- Returns whether it counted. The answer itself stays secret until everyone sees it.
create function public.pick_quiz(p_code text, p_number integer, p_choice integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  x public.quizzes;
begin
  perform private.advance_quiz(p_code);
  select q.* into x from public.quizzes q join public.rooms r on r.id = q.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' and auth.uid() = any(q.seats) for update of q;
  if not found or x.phase <> 'ask' or x.number is distinct from p_number
    or p_choice is null or p_choice not between 0 and 3 then return false; end if;
  insert into public.quiz_picks (room_id, number, user_id, choice, points)
    values (x.room_id, x.number, auth.uid(), p_choice,
      case when p_choice = (x.questions->(x.number - 1)->>'answer')::integer
        then 10 + greatest(1, least(5, ceil(extract(epoch from x.ends_at - now()) / 3)))::integer
        else 0 end)
    on conflict do nothing;
  if not found then return false; end if;
  perform private.advance_quiz(p_code);
  return true;
end;
$$;

create function private.reading_state(p_room uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'book', q.book,
    'readBy', floor(extract(epoch from q.read_by) * 1000))
  from public.quizzes q
  where q.room_id = p_room;
$$;

-- What a player may see. Nobody sees a right answer, or what the others
-- picked, before the time is up.
create function private.quiz_state(p_room uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'number', x.number,
    'of', jsonb_array_length(x.questions),
    'phase', x.phase,
    'changesAt', floor(extract(epoch from x.ends_at) * 1000),
    'question', case when x.phase in ('ask', 'show') then
      (x.questions->(x.number - 1)) - 'answer' end,
    'mine', (select k.choice from public.quiz_picks k
      where k.room_id = x.room_id and k.number = x.number and k.user_id = auth.uid()),
    'done', coalesce((select jsonb_agg(k.user_id) from public.quiz_picks k
      where k.room_id = x.room_id and k.number = x.number), '[]'),
    'answer', case when x.phase = 'show' then (x.questions->(x.number - 1)->>'answer')::integer end,
    'picks', case when x.phase = 'show' then coalesce((
      select jsonb_agg(jsonb_build_object('by', k.user_id, 'choice', k.choice) order by k.points desc)
      from public.quiz_picks k where k.room_id = x.room_id and k.number = x.number), '[]')
      else '[]' end,
    -- How many each player got right, once the questions are over.
    'right', case when x.phase = 'done' then (
      select jsonb_object_agg(s.id, (select count(*) from public.quiz_picks k
        where k.room_id = x.room_id and k.user_id = s.id and k.points > 0))
      from unnest(x.seats) s (id)) end)
  from public.quizzes x where x.room_id = p_room;
$$;

-- As before, and the questions of Book with Friends count too. The current one
-- only once everyone sees the answer.
create or replace function private.party_total(p_room uuid, p_user uuid) returns integer
language sql stable set search_path = '' as $$
  select (coalesce((select sum(p.total) from private.party_points(p_room) p where p.user_id = p_user), 0)
    + coalesce((select sum(k.points) from public.quiz_picks k join public.quizzes x on x.room_id = k.room_id
      where k.room_id = p_room and k.user_id = p_user
        and (k.number < x.number or x.phase <> 'ask')), 0))::integer;
$$;

-- As before. In Book with Friends, points from the questions are enough.
create or replace function private.end_party(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
begin
  update public.rooms set status = 'finished', last_game = gen_random_uuid()
    where id = p_room and status = 'playing' returning * into room;
  if not found or not exists (select 1 from public.room_players p
      where p.room_id = p_room and private.party_total(p_room, p.user_id) > 0) then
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
      cross join lateral (select private.party_total(p_room, p.user_id) as score) t
      where p.room_id = p_room
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- As before, with Book with Friends.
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
        when 'book' then private.party_total(new.id, p.user_id)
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
  if room.status <> 'finished' or room.game not in ('scribble', 'topic', 'guess', 'story', 'book') then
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
  if room.game in ('topic', 'story', 'book') and p_topic is null then return room.game; end if;

  -- Only a host may start a game, so the last one to tap is host for a moment.
  update public.rooms set host = auth.uid() where id = room.id;
  result := case room.game
    when 'topic' then public.start_topic(p_key, p_code, p_topic)
    when 'guess' then public.start_guess(p_code)
    when 'story' then public.start_story(p_key, p_code, p_topic)
    when 'book' then public.start_quiz(p_key, p_code, p_topic)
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
    'book', max(s.score) filter (where g.game = 'book'),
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
  quiz jsonb;
  reading jsonb;
begin
  -- The quiz first: when it is over, it opens the last round.
  perform private.advance_quiz(p_code);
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
  if room.game = 'book' then
    state := state || '{"round": null}';
    reading := private.reading_state(room.id);
    if room.status <> 'waiting' then
      quiz := private.quiz_state(room.id);
      party := private.party_state(room.id, room.status = 'finished');
    end if;
  end if;
  return state || jsonb_build_object('party', party, 'quiz', quiz, 'reading', reading, 'story', story, 'players', (
    select jsonb_agg(p || jsonb_build_object(
      'again', (p->>'id')::uuid = any(room.again),
      'wins', coalesce((room.wins->>(p->>'id'))::integer, 0))
      || case when story is not null then jsonb_build_object(
        'score', private.story_total(room.id, (p->>'id')::uuid),
        'gained', case when story->>'phase' = 'reveal'
          then private.story_total(room.id, (p->>'id')::uuid) else 0 end)
      -- How far they are in the book, for everyone who is reading it together.
      when room.game = 'book' and room.status = 'waiting' then jsonb_build_object(
        'page', (select g.page from public.reading_progress g
          where g.user_id = (p->>'id')::uuid and g.book = reading->>'book'))
      when room.game = 'book' and party is null then jsonb_build_object(
        'score', private.party_total(room.id, (p->>'id')::uuid),
        'gained', case when quiz->>'phase' = 'show' then coalesce((
          select k.points from public.quiz_picks k where k.room_id = room.id
            and k.number = (quiz->>'number')::integer and k.user_id = (p->>'id')::uuid), 0) else 0 end)
      when party is null then '{}' else jsonb_build_object(
        'score', private.party_total(room.id, (p->>'id')::uuid),
        'gained', coalesce((select q.total from private.party_points(room.id) q
          where q.user_id = (p->>'id')::uuid and q.number = (party->>'number')::integer), 0)) end
      order by n)
    from jsonb_array_elements(state->'players') with ordinality x (p, n)));
end;
$$;

revoke all on function private.advance_quiz(text),
  private.reading_state(uuid), private.quiz_state(uuid) from public;
revoke all on function public.create_book_room(text, text), public.start_quiz(text, text, jsonb), public.pick_quiz(text, integer, integer) from public, anon;
grant execute on function public.create_book_room(text, text), public.start_quiz(text, text, jsonb), public.pick_quiz(text, integer, integer) to authenticated;


-- Topic Battle: a round in which nobody said a word moves on sooner.
do $$
declare
  body text := pg_get_functiondef('private.advance_party(text)'::regprocedure);
  slow text := 'x.phase := ''reveal''; x.ends_at := now() + interval ''13 seconds'';';
begin
  -- Nothing to do if this file has run before.
  if position(slow in body) = 0 then return; end if;
  execute replace(body, slow, 'x.phase := ''reveal''; x.ends_at := now() + make_interval(secs =>
            case when exists (select 1 from public.party_says s where s.room_id = x.room_id
              and s.number = x.number and coalesce(s.text, '''') <> '''') then 13 else 6 end);');
end;
$$;

commit;
