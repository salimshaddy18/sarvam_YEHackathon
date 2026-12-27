-- Topic Battle: two players talk about one book question, read each other's
-- words, reply, and the AI scores both. Run after 20261226233000_battle_awards.sql.

begin;

create table public.debates (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  -- The question in every language of the app.
  topic jsonb not null,
  phase text not null default 'ready'
    check (phase in ('ready', 'talk', 'read', 'reply', 'judge')),
  -- When the phase is over. In 'judge': how long to wait for the last words.
  ends_at timestamptz not null,
  judging_since timestamptz,
  tries integer not null default 0,
  -- What the AI gave each player, by player id. Null until it is scored.
  verdict jsonb
);

-- What each player said: turn 1 is their talk and turn 2 their reply.
create table public.debate_turns (
  room_id uuid not null references public.debates (room_id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  turn integer not null check (turn in (1, 2)),
  text text not null default '',
  parts integer not null default 0,
  done boolean not null default false,
  primary key (room_id, user_id, turn)
);
create index debate_turns_user_key on public.debate_turns (user_id);

alter table public.debates enable row level security;
alter table public.debate_turns enable row level security;
revoke all on public.debates, public.debate_turns from anon, authenticated;

-- Topics, spoken words and scores come from our own server, which knows a long
-- random key (BATTLE_JUDGE_KEY). Only its fingerprint is here, so a player
-- cannot save their own score, and this file is safe to publish.
create function private.is_server(p_key text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
    = '2b441c3c8b0d0f4823b6c915c98ee77a57a00e24b5a066d493e8005d025d547f', false);
$$;

-- Whether everyone in the room has finished this turn.
create function private.all_done(p_room uuid, p_turn integer) returns boolean
language sql stable set search_path = '' as $$
  select not exists (
    select 1 from public.room_players p where p.room_id = p_room and not exists (
      select 1 from public.debate_turns t where t.room_id = p_room
        and t.user_id = p.user_id and t.turn = p_turn and t.done));
$$;

-- Ends the game. Without a verdict nothing is saved, as nobody was scored.
create function private.end_debate(p_room uuid) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
  given jsonb;
begin
  update public.rooms set status = 'finished', last_game = gen_random_uuid()
    where id = p_room and status = 'playing' returning * into room;
  if not found then return; end if;
  select verdict into given from public.debates where room_id = p_room;
  if given is null then return; end if;
  insert into public.battle_games (id, game, typing, players)
    select room.last_game, room.game, false, count(*)
    from public.room_players where room_id = p_room;
  insert into public.battle_scores (game_id, user_id, score, won)
    select room.last_game, x.user_id, x.score, x.score > 0 and x.score = x.top and x.others > 0
    from (
      select p.user_id, coalesce((given->p.user_id::text->>'total')::integer, 0) as score,
        max(coalesce((given->p.user_id::text->>'total')::integer, 0)) over () as top,
        count(*) over () - 1 as others
      from public.room_players p where p.room_id = p_room
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- Moves a debate on when its time is up or both players are done.
create function private.advance_debate(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  d public.debates;
begin
  select x.* into d from public.debates x join public.rooms r on r.id = x.room_id
    where r.code = p_code and r.status = 'playing' for update of x;
  if not found then return; end if;
  loop
    if d.phase = 'talk' and private.all_done(d.room_id, 1)
      or d.phase in ('reply', 'judge') and private.all_done(d.room_id, 2) then
      d.ends_at := least(d.ends_at, now());
    end if;
    exit when d.phase = 'judge' or now() < d.ends_at;
    case d.phase
      when 'ready' then d.phase := 'talk'; d.ends_at := d.ends_at + interval '60 seconds';
      when 'talk' then d.phase := 'read'; d.ends_at := d.ends_at + interval '20 seconds';
      when 'read' then d.phase := 'reply'; d.ends_at := d.ends_at + interval '30 seconds';
      else
        d.phase := 'judge';
        -- The last seconds of speech still have to be written out.
        d.ends_at := d.ends_at + case when private.all_done(d.room_id, 2)
          then interval '0' else interval '10 seconds' end;
    end case;
  end loop;
  update public.debates set phase = d.phase, ends_at = d.ends_at where room_id = d.room_id;
  -- The AI failed three times, or nobody came back for its answer.
  if d.phase = 'judge' and d.tries >= 3
    and (d.judging_since is null or d.judging_since < now() - interval '50 seconds') then
    perform private.end_debate(d.room_id);
  end if;
end;
$$;

-- Whether the words are in and nobody is scoring them yet.
create function private.may_judge(d public.debates) returns boolean
language sql stable set search_path = '' as $$
  select d.phase = 'judge' and d.verdict is null and d.tries < 3 and now() >= d.ends_at
    and (d.judging_since is null or d.judging_since < now() - interval '50 seconds');
$$;

-- Returns 'ok' or the name of an error, like start_scribble.
create function public.start_topic(p_key text, p_code text, p_topic jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if not private.is_server(p_key) then return 'failed'; end if;
  select * into room from public.rooms where code = p_code and game = 'topic' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  if (select count(*) from public.room_players where room_id = room.id) < 2 then
    return 'needFriends';
  end if;
  delete from public.debates where room_id = room.id;
  insert into public.debates (room_id, topic, ends_at)
    values (room.id, p_topic, now() + interval '12 seconds');
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- Adds to what the caller said. Speech may arrive a little late, because it has
-- to be written out first. Typed words may not. Returns whether they counted.
create function public.add_words(p_key text, p_code text, p_turn integer, p_text text, p_typed boolean)
  returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  d public.debates;
  late constant interval := case when p_typed then interval '3 seconds' else interval '10 seconds' end;
begin
  if not private.is_server(p_key) or coalesce(btrim(p_text), '') = '' then return false; end if;
  perform private.advance_debate(p_code);
  select x.* into d from public.debates x join public.rooms r on r.id = x.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' for update of x;
  if not found then return false; end if;
  if not (case p_turn
    when 1 then d.phase = 'talk' or d.phase = 'read' and now() < d.ends_at - interval '20 seconds' + late
    when 2 then d.phase = 'reply' or d.phase = 'judge' and d.judging_since is null
      and now() < d.ends_at - interval '10 seconds' + late
    else false end) then
    return false;
  end if;
  insert into public.debate_turns as t (room_id, user_id, turn, text, parts)
    values (d.room_id, auth.uid(), p_turn, left(btrim(p_text), 1500), 1)
    on conflict (room_id, user_id, turn) do update
      set text = left(btrim(t.text || ' ' || excluded.text), 1500), parts = t.parts + 1
      where t.parts < 4 and not t.done;
  return found;
end;
$$;

-- The caller has nothing more to say in this turn.
create function public.finish_turn(p_code text, p_turn integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.debate_turns (room_id, user_id, turn, done)
    select d.room_id, auth.uid(), p_turn, true
    from public.debates d join public.rooms r on r.id = d.room_id and r.status = 'playing'
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code
      and (p_turn = 1 and d.phase = 'talk' or p_turn = 2 and d.phase in ('reply', 'judge'))
    on conflict (room_id, user_id, turn) do update set done = true;
  perform private.advance_debate(p_code);
end;
$$;

-- Hands the words to our server for scoring, once. Null when there is nothing
-- to do, or another request is already on it.
create function public.claim_debate(p_key text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d public.debates;
begin
  if not private.is_server(p_key) then return null; end if;
  perform private.advance_debate(p_code);
  select x.* into d from public.debates x join public.rooms r on r.id = x.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and r.status = 'playing' for update of x;
  if not found or not private.may_judge(d) then return null; end if;
  update public.debates set judging_since = now(), tries = tries + 1 where room_id = d.room_id;
  return jsonb_build_object('topic', d.topic->>'en', 'players', (
    select jsonb_agg(jsonb_build_object('id', p.user_id,
      'talk', coalesce(a.text, ''), 'reply', coalesce(b.text, '')))
    from public.room_players p
    left join public.debate_turns a on a.room_id = p.room_id and a.user_id = p.user_id and a.turn = 1
    left join public.debate_turns b on b.room_id = p.room_id and b.user_id = p.user_id and b.turn = 2
    where p.room_id = d.room_id));
end;
$$;

-- Saves the scores and ends the game. Null means the AI failed: try again.
create function public.save_verdict(p_key text, p_code text, p_verdict jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  here uuid;
begin
  if not private.is_server(p_key) then return false; end if;
  update public.debates d set judging_since = null, verdict = p_verdict
    from public.rooms r join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.id = d.room_id and r.code = p_code and r.status = 'playing'
      and d.phase = 'judge' and d.judging_since is not null
    returning d.room_id into here;
  if not found then return false; end if;
  if p_verdict is null then perform private.advance_debate(p_code);
  else perform private.end_debate(here); end if;
  return true;
end;
$$;

-- What a player may see of the debate. The other player's words stay hidden
-- until that turn is over.
create function private.debate_state(p_room uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'topic', d.topic,
    'phase', d.phase,
    'changesAt', floor(extract(epoch from d.ends_at) * 1000),
    'ready', private.may_judge(d),
    'done', coalesce((select jsonb_agg(t.user_id) from public.debate_turns t
      where t.room_id = d.room_id and t.done
        and t.turn = case when d.phase in ('ready', 'talk', 'read') then 1 else 2 end), '[]'),
    'words', coalesce((select jsonb_agg(jsonb_build_object('by', t.user_id, 'turn', t.turn, 'text', t.text)
        order by t.turn, t.user_id)
      from public.debate_turns t where t.room_id = d.room_id and t.text <> ''
        and (t.user_id = auth.uid() or d.phase = 'judge' or t.turn = 1 and d.phase in ('read', 'reply'))
      ), '[]'),
    'verdict', d.verdict)
  from public.debates d where d.room_id = p_room;
$$;

-- The room as before, with the debate added.
alter function public.room_state(text) rename to room_base;
alter function public.room_base(text) set schema private;
create function public.room_state(p_code text) returns jsonb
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
  return state || jsonb_build_object('debate', debate,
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

-- As before, with a best score for Topic Battle.
create or replace function public.my_battles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- Nobody to beat alone, so those games only count for the best score.
    'played', count(*) filter (where g.players > 1),
    'won', count(*) filter (where s.won),
    'pick', max(s.score) filter (where g.game = 'scribble' and not g.typing),
    'type', max(s.score) filter (where g.game = 'scribble' and g.typing),
    'topic', max(s.score) filter (where g.game = 'topic'),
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

revoke all on function private.is_server(text), private.all_done(uuid, integer),
  private.end_debate(uuid), private.advance_debate(text), private.may_judge(public.debates),
  private.debate_state(uuid) from public;
revoke all on function private.room_base(text) from public, anon, authenticated;
revoke all on function public.start_topic(text, text, jsonb), public.finish_turn(text, integer),
  public.add_words(text, text, integer, text, boolean), public.claim_debate(text, text),
  public.save_verdict(text, text, jsonb), public.room_state(text) from public, anon;
grant execute on function public.start_topic(text, text, jsonb), public.finish_turn(text, integer),
  public.add_words(text, text, integer, text, boolean), public.claim_debate(text, text),
  public.save_verdict(text, text, jsonb), public.room_state(text) to authenticated;

commit;
