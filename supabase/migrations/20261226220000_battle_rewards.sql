-- Solo games, best scores, match history and quick reactions for Book Hunt.
-- Run after 20261226200000_battle_livelier.sql.

begin;

-- Finished games stay after their room is gone. Only accounts are kept, since
-- a guest is gone once they log out.
create table public.battle_games (
  id uuid primary key,
  typing boolean not null,
  players integer not null,
  played_at timestamptz not null default now()
);
create table public.battle_scores (
  game_id uuid not null references public.battle_games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null check (score >= 0),
  -- Nobody in the game scored more, and someone else was playing.
  won boolean not null,
  primary key (game_id, user_id)
);
create index battle_scores_user_key on public.battle_scores (user_id);

create table public.room_reactions (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in
    ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose')),
  created_at timestamptz not null default now()
);
create index room_reactions_room_key on public.room_reactions (room_id, id);

alter table public.battle_games enable row level security;
alter table public.battle_scores enable row level security;
alter table public.room_reactions enable row level security;
revoke all on public.battle_games, public.battle_scores, public.room_reactions
  from anon, authenticated;

-- The game this room finished last.
alter table public.rooms add column last_game uuid;

create function private.save_game(room public.rooms) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.battle_games (id, typing, players)
    select room.last_game, room.typing, count(*)
    from public.room_players where room_id = room.id;
  insert into public.battle_scores (game_id, user_id, score, won)
    select room.last_game, x.user_id, x.score,
      x.score > 0 and x.score = x.top and x.others > 0
    from (
      select p.user_id, greatest(0, coalesce(sum(s.points), 0)) as score,
        max(greatest(0, coalesce(sum(s.points), 0))) over () as top,
        count(*) over () - 1 as others
      from public.room_players p
      left join private.scribble_results(room.id) s on s.user_id = p.user_id
      where p.room_id = room.id
      group by p.user_id
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- One player is enough: they play against their own best score.
create or replace function public.start_scribble(p_code text, p_seconds integer, p_typing boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  lead constant interval := '4 seconds';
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
      case when not p_typing then private.scribble_choices(slug) end
    from (select slug, row_number() over (order by random()) as n
          from private.scribble_authors) picked
    where n <= 5;
  update public.rooms set status = 'playing', seconds = p_seconds, typing = p_typing
    where id = room.id;
  return 'ok';
end;
$$;

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  saved public.rooms;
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
    -- Several players can notice at once. Only the first one saves the game.
    update public.rooms set status = 'finished', last_game = gen_random_uuid()
      where id = room.id and status = 'playing' returning * into saved;
    if found then perform private.save_game(saved); end if;
    select * into room from public.rooms where id = room.id;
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
        'perfect', coalesce(this.perfect, false),
        -- How they played, for the title each one gets at the end.
        'stats', case when room.status = 'finished' then (
          select jsonb_build_object(
            'right', count(a.title_id),
            'wrong', count(*) filter (where a.title_id is null),
            'quick', coalesce(avg(a.points / case when a.number = 5 then 2 else 1 end - 10)
              filter (where a.title_id is not null), 0),
            'perfect', (select count(*) from private.scribble_results(room.id) s
              where s.user_id = p.user_id and s.perfect),
            'last', (select coalesce(sum(s.points), 0) from private.scribble_results(room.id) s
              where s.user_id = p.user_id and s.number = 5))
          from public.answers a where a.room_id = room.id and a.user_id = p.user_id) end
      ) order by p.joined_at, p.user_id)
      from public.room_players p join public.profiles f on f.id = p.user_id
      left join private.scribble_results(room.id) this
        on this.user_id = p.user_id and this.number = (now_round->>'number')::integer
      where p.room_id = room.id
    ),
    -- The caller's best score this way of playing. Null for guests.
    'best', case when room.status = 'finished' then (
      select jsonb_build_object('score', max(s.score), 'fresh',
        coalesce(max(s.score) filter (where g.id = room.last_game), 0)
          > coalesce(max(s.score) filter (where g.id <> room.last_game), 0))
      from public.battle_scores s join public.battle_games g on g.id = s.game_id
      where s.user_id = auth.uid() and g.typing = room.typing having count(*) > 0) end,
    -- Each screen plays a reaction once, by its id.
    'reactions', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'by', x.user_id) order by x.id)
      from public.room_reactions x
      where x.room_id = room.id and x.created_at > now() - interval '5 seconds'
    ), '[]'),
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

-- Returns whether it was sent.
create function public.send_reaction(p_code text, p_kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  here uuid;
begin
  select r.id into here from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found or p_kind not in
    ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose') then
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

-- The caller's best scores and how they did against friends. Null for guests.
create function public.my_battles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- Nobody to beat alone, so those games only count for the best score.
    'played', count(*) filter (where g.players > 1),
    'won', count(*) filter (where s.won),
    'pick', max(s.score) filter (where not g.typing),
    'type', max(s.score) filter (where g.typing),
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

revoke all on function private.save_game(public.rooms) from public;
revoke all on function public.send_reaction(text, text), public.my_battles() from public, anon;
grant execute on function public.send_reaction(text, text), public.my_battles() to authenticated;

commit;
