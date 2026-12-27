-- Topic Battle for one player: the AI takes the other side. Run after
-- 20261227090000_battle_topic.sql.

begin;

-- What the AI answers someone who plays alone. Null until a request is on it,
-- and empty until the answer is there.
alter table public.debates add column rival text;

-- Saves the AI's answer. An empty text asks to be the one who writes it, so
-- that only one request spends credits. Returns whether it worked.
create function public.set_rival(p_key text, p_code text, p_text text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_server(p_key) or p_text is null then return false; end if;
  perform private.advance_debate(p_code);
  update public.debates d set rival = left(btrim(p_text), 600),
      -- However long the AI took, there is time to read it.
      ends_at = case when p_text = '' then d.ends_at
        else greatest(d.ends_at, now() + interval '15 seconds') end
    from public.rooms r join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.id = d.room_id and r.code = p_code and r.status = 'playing' and d.phase = 'read'
      and (p_text = '' and d.rival is null or p_text <> '' and d.rival = '')
      and (select count(*) from public.room_players x where x.room_id = r.id) = 1;
  return found;
end;
$$;

-- As before, but one player is enough.
create or replace function public.start_topic(p_key text, p_code text, p_topic jsonb) returns text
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
  insert into public.debates (room_id, topic, ends_at)
    values (room.id, p_topic, now() + interval '12 seconds');
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- As before, with the AI's answer, so the reply can be scored against it.
create or replace function public.claim_debate(p_key text, p_code text) returns jsonb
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
  return jsonb_build_object('topic', d.topic->>'en', 'rival', coalesce(d.rival, ''), 'players', (
    select jsonb_agg(jsonb_build_object('id', p.user_id,
      'talk', coalesce(a.text, ''), 'reply', coalesce(b.text, '')))
    from public.room_players p
    left join public.debate_turns a on a.room_id = p.room_id and a.user_id = p.user_id and a.turn = 1
    left join public.debate_turns b on b.room_id = p.room_id and b.user_id = p.user_id and b.turn = 2
    where p.room_id = d.room_id));
end;
$$;

-- As before, with the AI's answer.
create or replace function private.debate_state(p_room uuid) returns jsonb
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
    'rival', d.rival,
    'verdict', d.verdict)
  from public.debates d where d.room_id = p_room;
$$;

revoke all on function public.set_rival(text, text, text) from public, anon;
grant execute on function public.set_rival(text, text, text) to authenticated;

commit;
