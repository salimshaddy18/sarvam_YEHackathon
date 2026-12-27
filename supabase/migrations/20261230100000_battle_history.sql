-- Past games, one line each. Everything here was already being saved.
-- Run after 20261227180000_battle_guess.sql.

begin;

-- Your last 20 games, newest first. Guests keep no scores, so a game against
-- one has no name and no score for them.
create function public.my_history() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', x.id, 'game', x.game, 'players', x.players, 'score', x.score, 'day', x.day,
    'rival', x.rival,
    'result', case
      when x.players < 2 then null
      when x.won and x.score = x.best then 'draw'
      when x.won then 'won'
      when x.best >= x.score and x.score > 0 or x.best > x.score then 'lost'
      -- Nobody scored, or a guest's score is not known.
      when x.score = 0 then case when x.saved = x.players then 'draw' end
      else 'lost' end
    ) order by x.played_at desc), '[]')
  from (
    select g.id, g.game, g.players, g.played_at, s.score, s.won, o.best, o.saved,
      (g.played_at at time zone 'Asia/Kolkata')::date as day,
      case when g.players = 2 then o.rival end as rival
    from public.battle_scores s
    join public.battle_games g on g.id = s.game_id
    cross join lateral (
      select max(b.score) as best, count(*) + 1 as saved,
        jsonb_agg(jsonb_build_object('username', f.username, 'name', f.display_name,
          'score', b.score))->0 as rival
      from public.battle_scores b join public.profiles f on f.id = b.user_id
      where b.game_id = g.id and b.user_id <> s.user_id
    ) o
    where s.user_id = auth.uid()
    order by g.played_at desc limit 20
  ) x;
$$;

revoke all on function public.my_history() from public, anon;
grant execute on function public.my_history() to authenticated;

commit;
