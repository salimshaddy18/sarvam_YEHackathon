-- The achievement for Guess the Book: three books found on the first clue.
-- Run after 20261230110000_battle_legends.sql, which lets its emote be sent.

begin;

-- As before, and it saves how many books were found on the first clue.
create or replace function private.advance_guess(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
begin
  update public.rooms r set status = 'finished', last_game = gen_random_uuid()
    where r.code = p_code and r.game = 'guess' and r.status = 'playing'
      and now() > (select max(ends_at) + interval '7 seconds'
        from public.guess_rounds where room_id = r.id)
    returning * into room;
  if not found then return; end if;
  insert into public.battle_games (id, game, typing, players)
    select room.last_game, room.game, room.typing, count(*)
    from public.room_players where room_id = room.id;
  insert into public.battle_scores (game_id, user_id, score, won, perfect)
    select room.last_game, x.user_id, x.score, x.score > 0 and x.score = x.top and x.others > 0, x.perfect
    from (
      select p.user_id, coalesce(sum(g.points), 0) as score,
        max(coalesce(sum(g.points), 0)) over () as top, count(*) over () - 1 as others,
        -- Found on the first clue.
        count(*) filter (where g.clues = 1 and g.points > 0) as perfect
      from public.room_players p
      left join private.guess_results(room.id) g on g.user_id = p.user_id
      where p.room_id = room.id group by p.user_id
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

-- As before, with one for Guess the Book.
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
    ('mic', (select coalesce(max(score), 0) from mine where game = 'topic'), 70),
    ('sleuth', (select coalesce(sum(perfect), 0) from mine where game = 'guess'), 3)
  ) x (emote, have, need);
$$;

commit;
