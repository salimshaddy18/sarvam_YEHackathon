-- Streaks in Book Hunt, an achievement for Topic Battle, how much someone beat
-- their best score by, and this week's scores among friends.
-- Run after 20261227150000_battle_say.sql.

begin;

-- As before, with points for right answers in a row: 5 more for each one from
-- the third on. A wrong pick or a round without a book ends the row.
drop function private.scribble_results(uuid);
create function private.scribble_results(p_room uuid)
  returns table (user_id uuid, number integer, found integer, perfect boolean,
    points integer, bonus integer, streak integer)
language sql stable set search_path = '' as $$
  with marks as (
    -- When naming books, a wrong guess costs nothing, so it is left out.
    select a.user_id, a.number, a.id, a.title_id is not null as hit, a.points, r.choices is not null as pick
    from public.answers a
    join public.rounds r on r.room_id = a.room_id and r.number = a.number
    where a.room_id = p_room and (a.title_id is not null or r.choices is not null)
    union all
    select p.user_id, r.number, 0, false, 0, false
    from public.room_players p join public.rounds r on r.room_id = p.room_id
    where p.room_id = p_room and r.ends_at < now() and not exists (
      select 1 from public.answers a where a.room_id = p_room and a.number = r.number
        and a.user_id = p.user_id and a.title_id is not null)
  ), parts as (
    select *, count(*) filter (where not hit) over (partition by user_id order by number, id) as part
    from marks
  ), rows as (
    select *, count(*) filter (where hit) over (partition by user_id, part order by number, id) as row
    from parts
  ), rounds as (
    select user_id, number, count(*) filter (where hit)::integer as found,
      bool_and(pick and hit) and count(*) = 4 as perfect, sum(points)::integer as points,
      (count(*) filter (where hit and row >= 3) * 5)::integer as bonus,
      (array_agg(row order by id desc))[1]::integer as streak,
      case when number = 5 then 2 else 1 end as times
    from rows group by user_id, number
  )
  select user_id, number, found, perfect,
    points + (bonus + case when perfect then 10 else 0 end) * times, bonus * times, streak
  from rounds;
$$;

-- As before, with one for Topic Battle.
create or replace function private.awards(p_user uuid)
  returns table (emote text, have integer, need integer)
language sql stable set search_path = '' as $$
  with mine as (
    select s.score, s.won, s.perfect, g.typing, g.game
    from public.battle_scores s join public.battle_games g on g.id = s.game_id
    where s.user_id = p_user
  )
  select x.emote, least(x.have, x.need)::integer, x.need from (values
    ('ghost', (select count(*) from mine where won), 1),
    ('quill', (select count(*) from mine where won and typing), 1),
    ('boom', (select coalesce(sum(perfect), 0) from mine where game = 'scribble'), 3),
    ('worm', (select count(*) from mine), 10),
    ('dragon', (select coalesce(max(score), 0) from mine), 200),
    ('king', (select count(*) from mine where won), 5),
    ('mic', (select coalesce(max(score), 0) from mine where game = 'topic'), 70)
  ) x (emote, have, need);
$$;

alter table public.room_reactions drop constraint room_reactions_kind_check;
alter table public.room_reactions add constraint room_reactions_kind_check check (kind in
  ('clap', 'laugh', 'wow', 'fire', 'heart', 'cry', 'wellPlayed', 'soClose',
   'ghost', 'quill', 'boom', 'worm', 'dragon', 'king', 'mic'));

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
     'ghost', 'quill', 'boom', 'worm', 'dragon', 'king', 'mic')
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

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb;
  room public.rooms;
  debate jsonb;
  guess jsonb;
begin
  perform private.advance_debate(p_code);
  -- Guess the Book has its own file, which may not have run.
  if exists (select 1 from public.rooms r where r.code = p_code and r.game = 'guess') then
    perform private.advance_guess(p_code);
  end if;
  state := private.room_base(p_code);
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  if room.game = 'topic' then
    if room.status <> 'waiting' then debate := private.debate_state(room.id); end if;
    state := state || jsonb_build_object('round', null, 'players', (
      select jsonb_agg(p || jsonb_build_object('score',
        coalesce((debate->'verdict'->(p->>'id')->>'total')::integer, 0)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)));
  elsif room.game = 'scribble' and room.status <> 'waiting' then
    -- Right answers in a row until now, and what that earned in this round.
    state := state || jsonb_build_object('players', (
      select jsonb_agg(p || jsonb_build_object(
        'streak', coalesce((select s.streak from private.scribble_results(room.id) s
          where s.user_id = (p->>'id')::uuid order by s.number desc limit 1), 0),
        'bonus', coalesce((select s.bonus from private.scribble_results(room.id) s
          where s.user_id = (p->>'id')::uuid
            and s.number = (state#>>'{round,number}')::integer), 0)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)));
  elsif room.game = 'guess' then
    if room.status = 'playing' then guess := private.guess_state(room.id); end if;
    state := state || jsonb_build_object('round', null, 'players', (
      select jsonb_agg(p || jsonb_build_object(
        'score', (select coalesce(sum(g.points), 0) from private.guess_results(room.id) g
          where g.user_id = (p->>'id')::uuid),
        -- This round only: how far they are, never what they guessed.
        'gained', coalesce(this.points, 0),
        'clues', coalesce(this.clues, 1),
        'done', coalesce(this.done, false)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)
      left join private.guess_results(room.id) this
        on this.user_id = (p->>'id')::uuid and this.number = (guess->>'number')::integer),
      'authors', case when room.status = 'finished' then coalesce((
        select jsonb_agg(distinct a.names->>'en') from public.guess_rounds r
          join private.scribble_titles t on t.id = r.title_id
          join private.scribble_authors a on a.slug = t.author
        where r.room_id = room.id), '[]') else '[]' end);
  end if;
  return state || jsonb_build_object('debate', debate, 'guess', guess, 'voice', room.voice,
    -- The caller's best score in this game. Null for guests.
    'best', case when room.status = 'finished' then (
      select jsonb_build_object('score', max(s.score),
        'before', max(s.score) filter (where g.id is distinct from room.last_game), 'fresh',
        coalesce(max(s.score) filter (where g.id = room.last_game), 0)
          > coalesce(max(s.score) filter (where g.id <> room.last_game), 0))
      from public.battle_scores s join public.battle_games g on g.id = s.game_id
      where s.user_id = auth.uid() and g.game = room.game and g.typing = room.typing
      having count(*) > 0) end);
end;
$$;

-- The best scores since Monday, of the caller and their friends, for each way
-- to play. The week starts at midnight in India.
create function public.friend_scores() returns jsonb
language sql stable security definer set search_path = '' as $$
  with people as (
    select auth.uid() as id
    union
    select case when f.requester = auth.uid() then f.addressee else f.requester end
    from public.friendships f
    where f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)
  ), best as (
    select s.user_id, max(s.score) as score,
      case when g.game <> 'scribble' then g.game when g.typing then 'type' else 'pick' end as way
    from people p join public.battle_scores s on s.user_id = p.id
    join public.battle_games g on g.id = s.game_id
    where s.score > 0 and g.played_at >=
      date_trunc('week', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
    group by 1, 3
  ), placed as (
    select *, rank() over (partition by way order by score desc) as place from best
  )
  select jsonb_build_object(
    'friends', (select count(*) - 1 from people),
    'scores', coalesce((
      select jsonb_agg(jsonb_build_object('way', b.way, 'place', b.place, 'score', b.score,
        'me', b.user_id = auth.uid(), 'username', f.username, 'name', f.display_name)
        order by b.way, b.place, f.username)
      from placed b join public.profiles f on f.id = b.user_id
      where b.place <= 10 or b.user_id = auth.uid()), '[]'));
$$;

revoke all on function private.scribble_results(uuid) from public;
revoke all on function public.friend_scores() from public, anon;
grant execute on function public.friend_scores() to authenticated;

commit;
