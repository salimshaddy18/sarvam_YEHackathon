-- Topic Battle for a group: four quick rounds. Everyone gets a silly prompt of
-- their own and 20 seconds to answer. Then all answers are shown one by one,
-- everybody votes for the best one, and the AI adds a few points and a joke.
-- The old two-player debate keeps working for older versions of the app.
-- Run after 20261230100000_battle_history.sql.

begin;

create or replace function private.room_seats(game text) returns integer
language sql immutable set search_path = '' as $$ select 8; $$;

create table public.parties (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  -- [{"kind": "hot", "topics": [one per seat, in every language]}]
  rounds jsonb not null,
  -- Who plays. Their place here decides which topic they get.
  seats uuid[] not null,
  number integer not null default 1,
  phase text not null default 'ready'
    check (phase in ('ready', 'talk', 'settle', 'show', 'vote', 'judge', 'reveal')),
  ends_at timestamptz not null,
  -- The order of the answers, and until when each one is on stage.
  shows jsonb not null default '[]',
  judging_since timestamptz,
  tries integer not null default 0,
  -- By round: {"1": {"scores": {"user id": 7}, "joke": {…}, "titles": {…}}}
  verdicts jsonb not null default '{}'
);

create table public.party_says (
  room_id uuid not null references public.parties (room_id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  number integer not null,
  text text not null default '',
  parts integer not null default 0,
  done boolean not null default false,
  -- What their screen is in, so the AI knows which languages to joke in.
  language text,
  primary key (room_id, user_id, number)
);
create index party_says_user_key on public.party_says (user_id);

create table public.party_votes (
  room_id uuid not null references public.parties (room_id) on delete cascade,
  number integer not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  vote uuid not null references public.profiles (id) on delete cascade,
  primary key (room_id, number, user_id)
);
create index party_votes_user_key on public.party_votes (user_id);
create index party_votes_vote_key on public.party_votes (vote);

alter table public.parties enable row level security;
alter table public.party_says enable row level security;
alter table public.party_votes enable row level security;
revoke all on public.parties, public.party_says, public.party_votes from anon, authenticated;

create function private.party_topic(x public.parties, p_user uuid, p_number integer) returns jsonb
language sql immutable set search_path = '' as $$
  select x.rounds->(p_number - 1)->'topics'->(array_position(x.seats, p_user) - 1);
$$;

-- Points of the rounds that everyone has seen. A vote is 10 and the AI gives up
-- to 10, so friends always count for more. Alone, nobody votes, and the AI's
-- points count three times. The last round is double.
create function private.party_points(p_room uuid)
  returns table (user_id uuid, number integer, ai integer, votes integer, total integer)
language sql stable set search_path = '' as $$
  select p.id, p.n, p.ai * p.times, p.votes * p.times, (p.ai + p.votes) * p.times
  from (
    select s.id, n,
      case when n = jsonb_array_length(x.rounds) then 2 else 1 end as times,
      coalesce((x.verdicts->n::text->'scores'->>s.id::text)::integer, 0)
        * case when cardinality(x.seats) = 1 then 3 else 1 end as ai,
      10 * (select count(*) from public.party_votes v
        where v.room_id = x.room_id and v.number = n and v.vote = s.id)::integer as votes
    from public.parties x, unnest(x.seats) s (id), generate_series(1, x.number) n
    where x.room_id = p_room and (n < x.number or x.phase = 'reveal')
  ) p;
$$;

create function private.party_total(p_room uuid, p_user uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(p.total), 0)::integer from private.party_points(p_room) p where p.user_id = p_user;
$$;

-- Players who are in the game, in the room and at their screen.
create function private.party_here(x public.parties) returns setof uuid
language sql stable set search_path = '' as $$
  select p.user_id from public.room_players p
  where p.room_id = x.room_id and p.user_id = any(x.seats) and p.seen_at > now() - interval '20 seconds';
$$;

-- Whose answers this player may vote for. With two players that includes their
-- own, or the vote would mean nothing.
create function private.party_choices(x public.parties, p_user uuid) returns setof uuid
language sql stable set search_path = '' as $$
  select s.user_id from public.party_says s
  join public.room_players p on p.room_id = s.room_id and p.user_id = s.user_id
  where s.room_id = x.room_id and s.number = x.number and s.text <> ''
    and (s.user_id <> p_user or cardinality(x.seats) = 2);
$$;

create function private.may_judge_party(x public.parties) returns boolean
language sql stable set search_path = '' as $$
  select x.phase in ('show', 'vote', 'judge') and not x.verdicts ? x.number::text and x.tries < 3
    and (x.judging_since is null or x.judging_since < now() - interval '45 seconds');
$$;

-- Ends the game and saves the scores, unless nobody got a single point.
create function private.end_party(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
begin
  update public.rooms set status = 'finished', last_game = gen_random_uuid()
    where id = p_room and status = 'playing' returning * into room;
  if not found or not exists (select 1 from private.party_points(p_room) p where p.total > 0) then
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

-- Moves the game on when the time is up, or as soon as everyone is ready.
create function private.advance_party(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  x public.parties;
  over boolean;
  spoken boolean;
  seconds numeric;
  before text;
begin
  select y.* into x from public.parties y join public.rooms r on r.id = y.room_id
    where r.code = p_code and r.status = 'playing' for update of y;
  if not found then return; end if;
  loop
    before := x.phase;
    over := now() >= x.ends_at;
    if x.phase in ('talk', 'settle') and not exists (
      select 1 from private.party_here(x) h (id) where not exists (
        select 1 from public.party_says s where s.room_id = x.room_id
          and s.number = x.number and s.user_id = h.id and s.done)) then
      x.phase := 'settle';
      over := true;
    end if;
    case x.phase
      when 'ready' then
        if over then
          x.phase := 'talk'; x.ends_at := now() + interval '20 seconds';
        end if;
      when 'talk' then
        -- The last seconds of speech still have to be written out.
        if over then
          x.phase := 'settle'; x.ends_at := now() + interval '8 seconds';
        end if;
      when 'settle' then
        if over then
          select coalesce(jsonb_agg(jsonb_build_object('by', t.id,
              'until', floor((extract(epoch from now()) + t.until) * 1000)) order by t.turn), '[]'),
            coalesce(max(t.until), 0), coalesce(bool_or(t.said), false)
            into x.shows, seconds, spoken
          from (
            select o.id, o.turn, o.said, sum(o.secs) over (order by o.turn) as until
            from (
              select s.id, coalesce(y.text, '') <> '' as said,
                -- Another player opens each round.
                (s.n + x.number) % cardinality(x.seats) as turn,
                case when coalesce(y.text, '') = '' then 3
                  else least(15, greatest(5, 3.5 + length(y.text) / 22.0)) end as secs
              from unnest(x.seats) with ordinality s (id, n)
              join public.room_players p on p.room_id = x.room_id and p.user_id = s.id
              left join public.party_says y on y.room_id = x.room_id
                and y.user_id = s.id and y.number = x.number
            ) o
          ) t;
          if not spoken then
            x.verdicts := x.verdicts || jsonb_build_object(x.number, '{"scores": {}}'::jsonb);
            x.phase := 'judge'; x.ends_at := now();
          elsif cardinality(x.seats) = 1 then
            x.phase := 'judge'; x.ends_at := now() + interval '25 seconds';
          else
            x.phase := 'show'; x.ends_at := now() + make_interval(secs => seconds::double precision);
          end if;
        end if;
      when 'show' then
        if over then
          x.phase := 'vote'; x.ends_at := now() + interval '15 seconds';
        end if;
      when 'vote' then
        if over or not exists (
          select 1 from private.party_here(x) h (id)
          where exists (select 1 from private.party_choices(x, h.id))
            and not exists (select 1 from public.party_votes v
              where v.room_id = x.room_id and v.number = x.number and v.user_id = h.id)) then
          x.phase := 'judge'; x.ends_at := now() + interval '25 seconds';
        end if;
      when 'judge' then
        -- If the AI does not answer, the votes still count.
        if x.verdicts ? x.number::text or over
          or x.tries >= 3 and x.judging_since is null then
          if not x.verdicts ? x.number::text then
            x.verdicts := x.verdicts || jsonb_build_object(x.number, '{"scores": {}}'::jsonb);
          end if;
          x.phase := 'reveal'; x.ends_at := now() + interval '13 seconds';
        end if;
      when 'reveal' then
        if over and x.number < jsonb_array_length(x.rounds) then
          x.number := x.number + 1; x.phase := 'ready'; x.ends_at := now() + interval '7 seconds';
          x.shows := '[]'; x.tries := 0; x.judging_since := null;
        end if;
    end case;
    exit when x.phase = before;
  end loop;
  update public.parties set number = x.number, phase = x.phase, ends_at = x.ends_at, shows = x.shows,
      tries = x.tries, judging_since = x.judging_since, verdicts = x.verdicts
    where room_id = x.room_id;
  if x.phase = 'reveal' and now() >= x.ends_at then perform private.end_party(x.room_id); end if;
end;
$$;

-- Returns 'ok' or the name of an error, like start_scribble.
create function public.start_party(p_key text, p_code text, p_rounds jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if not private.is_server(p_key) then return 'failed'; end if;
  select * into room from public.rooms where code = p_code and game = 'topic' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  delete from public.debates where room_id = room.id;
  delete from public.parties where room_id = room.id;
  insert into public.parties (room_id, rounds, seats, ends_at)
    select room.id, p_rounds, array_agg(p.user_id order by p.joined_at, p.user_id),
      -- Time to turn on a microphone.
      now() + interval '14 seconds'
    from public.room_players p where p.room_id = room.id;
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- As before for one question. A list of rounds starts the new game, so that
-- rematch() can start both.
create or replace function public.start_topic(p_key text, p_code text, p_topic jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if jsonb_typeof(p_topic) = 'array' then return public.start_party(p_key, p_code, p_topic); end if;
  if not private.is_server(p_key) then return 'failed'; end if;
  select * into room from public.rooms where code = p_code and game = 'topic' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  delete from public.parties where room_id = room.id;
  delete from public.debates where room_id = room.id;
  insert into public.debates (room_id, topic, ends_at)
    values (room.id, p_topic, now() + interval '12 seconds');
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- Adds to what the caller said in this round. Returns whether it counted.
create function public.say_party(p_key text, p_code text, p_number integer, p_text text,
  p_typed boolean, p_language text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  x public.parties;
begin
  if not private.is_server(p_key) or coalesce(btrim(p_text), '') = '' then return false; end if;
  perform private.advance_party(p_code);
  select y.* into x from public.parties y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' and auth.uid() = any(y.seats) for update of y;
  if not found or x.number <> p_number then return false; end if;
  -- Speech may arrive a little late, because it has to be written out first.
  if not (x.phase = 'talk'
    or x.phase = 'settle' and (not p_typed or now() < x.ends_at - interval '5 seconds')) then
    return false;
  end if;
  insert into public.party_says as s (room_id, user_id, number, text, parts, language)
    values (x.room_id, auth.uid(), p_number, left(btrim(p_text), 600), 1, left(p_language, 5))
    on conflict (room_id, user_id, number) do update
      set text = left(btrim(s.text || ' ' || excluded.text), 600), parts = s.parts + 1
      where s.parts < 3 and not s.done;
  return found;
end;
$$;

-- The caller has nothing more to say in this round.
create function public.finish_party(p_code text, p_number integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.party_says (room_id, user_id, number, done)
    select x.room_id, auth.uid(), p_number, true
    from public.parties x join public.rooms r on r.id = x.room_id and r.status = 'playing'
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and x.number = p_number and x.phase in ('talk', 'settle')
      and auth.uid() = any(x.seats)
    on conflict (room_id, user_id, number) do update set done = true;
  perform private.advance_party(p_code);
end;
$$;

-- Votes for the best answer. They may change their mind until time is up.
create function public.vote_party(p_code text, p_number integer, p_vote uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  x public.parties;
begin
  perform private.advance_party(p_code);
  select y.* into x from public.parties y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' and auth.uid() = any(y.seats) for update of y;
  if not found or x.number <> p_number or x.phase <> 'vote'
    or not exists (select 1 from private.party_choices(x, auth.uid()) c (id) where c.id = p_vote) then
    return false;
  end if;
  insert into public.party_votes (room_id, number, user_id, vote)
    values (x.room_id, p_number, auth.uid(), p_vote)
    on conflict (room_id, number, user_id) do update set vote = excluded.vote;
  perform private.advance_party(p_code);
  return true;
end;
$$;

-- Hands the answers to our server for scoring, once. Null when there is nothing
-- to do, or another request is already on it.
create function public.claim_party(p_key text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  x public.parties;
begin
  if not private.is_server(p_key) then return null; end if;
  perform private.advance_party(p_code);
  select y.* into x from public.parties y join public.rooms r on r.id = y.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' for update of y;
  if not found or not private.may_judge_party(x) then return null; end if;
  update public.parties set judging_since = now(), tries = tries + 1 where room_id = x.room_id;
  return jsonb_build_object(
    'number', x.number, 'kind', x.rounds->(x.number - 1)->>'kind',
    'last', x.number = jsonb_array_length(x.rounds),
    -- Who has had a joke already, so the next one is about someone else.
    'teased', coalesce((select jsonb_agg(v->'joke'->>'by') from jsonb_each(x.verdicts) e (k, v)
      where v->'joke'->>'by' is not null), '[]'),
    'players', (
      select jsonb_agg(jsonb_build_object('id', s.id,
        'topic', private.party_topic(x, s.id, x.number)->>'en',
        'text', coalesce(y.text, ''),
        'language', (select z.language from public.party_says z where z.room_id = x.room_id
          and z.user_id = s.id and z.language is not null order by z.number desc limit 1),
        'earlier', coalesce((select jsonb_agg(z.text order by z.number) from public.party_says z
          where z.room_id = x.room_id and z.user_id = s.id and z.number < x.number and z.text <> ''), '[]'))
        order by s.n)
      from unnest(x.seats) with ordinality s (id, n)
      join public.room_players p on p.room_id = x.room_id and p.user_id = s.id
      left join public.party_says y on y.room_id = x.room_id and y.user_id = s.id and y.number = x.number));
end;
$$;

-- Saves the AI's points and joke. Null means it failed: it may be asked again.
create function public.save_party(p_key text, p_code text, p_number integer, p_verdict jsonb)
  returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_server(p_key) then return false; end if;
  update public.parties x set judging_since = null,
      verdicts = case when p_verdict is null then x.verdicts
        else x.verdicts || jsonb_build_object(p_number, p_verdict) end
    from public.rooms r join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.id = x.room_id and r.code = p_code and r.status = 'playing'
      and x.number = p_number and x.judging_since is not null
      and x.phase in ('show', 'vote', 'judge') and not x.verdicts ? p_number::text;
  if not found then return false; end if;
  perform private.advance_party(p_code);
  return true;
end;
$$;

-- What a player may see. Answers stay hidden until the show, and points and
-- votes until the reveal.
create function private.party_state(p_room uuid, p_over boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'number', x.number,
    'of', jsonb_array_length(x.rounds),
    'kind', x.rounds->(x.number - 1)->>'kind',
    'phase', x.phase,
    'changesAt', floor(extract(epoch from x.ends_at) * 1000),
    'ready', private.may_judge_party(x),
    'topic', private.party_topic(x, auth.uid(), x.number),
    'mine', coalesce((select s.text from public.party_says s
      where s.room_id = x.room_id and s.number = x.number and s.user_id = auth.uid()), ''),
    'done', coalesce((select jsonb_agg(s.user_id) from public.party_says s
      where s.room_id = x.room_id and s.number = x.number and s.done), '[]'),
    'voted', coalesce((select jsonb_agg(v.user_id) from public.party_votes v
      where v.room_id = x.room_id and v.number = x.number), '[]'),
    'vote', (select v.vote from public.party_votes v
      where v.room_id = x.room_id and v.number = x.number and v.user_id = auth.uid()),
    'says', case when x.phase in ('show', 'vote', 'judge') then coalesce((
      select jsonb_agg(w || jsonb_build_object(
        'topic', private.party_topic(x, (w->>'by')::uuid, x.number),
        'text', coalesce((select s.text from public.party_says s where s.room_id = x.room_id
          and s.number = x.number and s.user_id = (w->>'by')::uuid), '')) order by n)
      from jsonb_array_elements(x.shows) with ordinality e (w, n)), '[]') else '[]' end,
    -- The round being revealed, or every round once the game is over.
    'rounds', case when x.phase = 'reveal' then (
      select jsonb_agg(jsonb_build_object(
        'number', n, 'kind', x.rounds->(n - 1)->>'kind',
        'joke', x.verdicts->n::text->'joke',
        'says', (select jsonb_agg(jsonb_build_object('by', q.user_id,
            'topic', private.party_topic(x, q.user_id, n),
            'text', coalesce(s.text, ''), 'ai', q.ai, 'votes', q.votes, 'total', q.total,
            'from', coalesce((select jsonb_agg(v.user_id) from public.party_votes v
              where v.room_id = x.room_id and v.number = n and v.vote = q.user_id), '[]'))
            order by q.total desc, q.ai desc, array_position(x.seats, q.user_id))
          from private.party_points(x.room_id) q
          join public.room_players p on p.room_id = x.room_id and p.user_id = q.user_id
          left join public.party_says s on s.room_id = x.room_id
            and s.user_id = q.user_id and s.number = n
          where q.number = n)) order by n)
      from generate_series(case when p_over then 1 else x.number end, x.number) n) else '[]' end,
    'titles', case when p_over then
      x.verdicts->(jsonb_array_length(x.rounds))::text->'titles' end)
  from public.parties x where x.room_id = p_room;
$$;

-- As before, but a win in the new Topic Battle counts too.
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

-- As before, with the new Topic Battle.
create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb;
  room public.rooms;
  party jsonb;
begin
  perform private.advance_party(p_code);
  state := private.room_live(p_code);
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  if room.game = 'topic' and room.status <> 'waiting' then
    party := private.party_state(room.id, room.status = 'finished');
  end if;
  return state || jsonb_build_object('party', party, 'players', (
    select jsonb_agg(p || jsonb_build_object(
      'again', (p->>'id')::uuid = any(room.again),
      'wins', coalesce((room.wins->>(p->>'id'))::integer, 0))
      || case when party is null then '{}' else jsonb_build_object(
        'score', private.party_total(room.id, (p->>'id')::uuid),
        'gained', coalesce((select q.total from private.party_points(room.id) q
          where q.user_id = (p->>'id')::uuid and q.number = (party->>'number')::integer), 0)) end
      order by n)
    from jsonb_array_elements(state->'players') with ordinality x (p, n)));
end;
$$;

revoke all on function private.party_topic(public.parties, uuid, integer),
  private.party_points(uuid), private.party_total(uuid, uuid), private.party_here(public.parties),
  private.party_choices(public.parties, uuid), private.may_judge_party(public.parties),
  private.end_party(uuid), private.advance_party(text), private.party_state(uuid, boolean) from public;
revoke all on function public.start_party(text, text, jsonb),
  public.say_party(text, text, integer, text, boolean, text), public.finish_party(text, integer),
  public.vote_party(text, integer, uuid), public.claim_party(text, text),
  public.save_party(text, text, integer, jsonb) from public, anon;
grant execute on function public.start_party(text, text, jsonb),
  public.say_party(text, text, integer, text, boolean, text), public.finish_party(text, integer),
  public.vote_party(text, integer, uuid), public.claim_party(text, text),
  public.save_party(text, text, integer, jsonb) to authenticated;

commit;
