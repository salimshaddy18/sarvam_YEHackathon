-- Person 3's reading relay: one reader explains a chapter aloud, the other
-- listens and takes a three-question quiz, and passing opens the next chapter.
-- Readers can only look at their own relays. Every change goes through the
-- functions below, and nobody can read the quiz answers.

begin;

create table public.relays (
  id uuid primary key default gen_random_uuid(),
  book text not null check (book ~ '^[a-z0-9-]{1,100}$'),
  chapters integer not null check (chapters between 1 and 500),
  chapter integer not null default 0 check (chapter >= 0),
  creator uuid not null references public.profiles (id) on delete cascade,
  -- The same person as the creator when someone practises alone.
  partner uuid not null references public.profiles (id) on delete cascade,
  teacher uuid not null references public.profiles (id) on delete cascade,
  stage text not null default 'explain' check (stage in ('explain', 'answer', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.relay_turns (
  id uuid primary key default gen_random_uuid(),
  relay_id uuid not null references public.relays (id) on delete cascade,
  chapter integer not null,
  teacher uuid not null references public.profiles (id) on delete cascade,
  transcript text not null check (char_length(transcript) between 1 and 6000),
  -- [{ "point": text, "covered": boolean }]
  points jsonb not null,
  -- [{ "id": uuid, "seconds": integer }] in the voice-notes bucket
  clips jsonb not null default '[]',
  score integer,
  passed boolean,
  created_at timestamptz not null default now()
);
create index relay_turns_relay_key on public.relay_turns (relay_id, created_at);

-- [{ "question": text, "options": [4 texts], "answer": 0-3, "point": index }]
create table public.relay_keys (
  turn_id uuid primary key references public.relay_turns (id) on delete cascade,
  quiz jsonb not null
);

alter table public.relays enable row level security;
alter table public.relay_turns enable row level security;
alter table public.relay_keys enable row level security;
revoke all on public.relays, public.relay_turns, public.relay_keys from anon, authenticated;
grant select, delete on public.relays to authenticated;
grant select on public.relay_turns to authenticated;

create policy "Both readers see it" on public.relays for select to authenticated
  using ((select auth.uid()) in (creator, partner));
create policy "Either reader ends it" on public.relays for delete to authenticated
  using ((select auth.uid()) in (creator, partner));
create policy "Both readers see the turns" on public.relay_turns for select to authenticated
  using (exists (select 1 from public.relays r where r.id = relay_id
    and (select auth.uid()) in (r.creator, r.partner)));

create function public.start_relay(p_book text, p_chapters integer, p_friend uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  made uuid;
begin
  if me is null then return null; end if;
  if p_friend is not null and p_friend <> me and not exists (
    select 1 from public.friendships f where f.status = 'accepted'
      and ((f.requester = me and f.addressee = p_friend)
        or (f.requester = p_friend and f.addressee = me))
  ) then return null; end if;
  if (select count(*) from public.relays where creator = me) >= 30 then return null; end if;
  insert into public.relays (book, chapters, creator, partner, teacher)
  values (p_book, p_chapters, me, coalesce(p_friend, me), me)
  returning id into made;
  return made;
end;
$$;

create function public.explain_relay(
  p_relay uuid, p_transcript text, p_points jsonb, p_quiz jsonb, p_clips jsonb
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  r public.relays;
  turn uuid;
begin
  select * into r from public.relays where id = p_relay for update;
  if r.id is null or r.teacher is distinct from auth.uid() or r.stage <> 'explain'
    or jsonb_array_length(p_quiz) <> 3 or jsonb_array_length(p_clips) > 6
  then return false; end if;
  insert into public.relay_turns (relay_id, chapter, teacher, transcript, points, clips)
  values (r.id, r.chapter, r.teacher, p_transcript, p_points, p_clips)
  returning id into turn;
  insert into public.relay_keys (turn_id, quiz) values (turn, p_quiz);
  update public.relays set stage = 'answer', updated_at = now() where id = r.id;
  return true;
end;
$$;

-- The questions without their answers, for the listener.
create function public.relay_quiz(p_relay uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select (
    select jsonb_agg(jsonb_build_object('question', q -> 'question', 'options', q -> 'options') order by n)
    from jsonb_array_elements(k.quiz) with ordinality as list(q, n)
  )
  from public.relays r
  join lateral (
    select id from public.relay_turns where relay_id = r.id order by created_at desc limit 1
  ) t on true
  join public.relay_keys k on k.turn_id = t.id
  where r.id = p_relay and r.stage = 'answer'
    and auth.uid() = case when r.teacher = r.creator then r.partner else r.creator end;
$$;

-- Two right answers pass. After a fail, a question about a point the teacher
-- missed sends it back to the teacher. Otherwise the listener listens again.
create function public.answer_relay(p_relay uuid, p_choices integer[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.relays;
  t public.relay_turns;
  quiz jsonb;
  listener uuid;
  right_count integer := 0;
  missed boolean := false;
  wrong jsonb := '[]';
  outcome text;
begin
  select * into r from public.relays where id = p_relay for update;
  if r.id is null or r.stage <> 'answer' then return null; end if;
  listener := case when r.teacher = r.creator then r.partner else r.creator end;
  if listener is distinct from auth.uid() then return null; end if;
  select * into t from public.relay_turns where relay_id = r.id order by created_at desc limit 1;
  select k.quiz into quiz from public.relay_keys k where k.turn_id = t.id;

  for i in 0 .. 2 loop
    if (quiz -> i ->> 'answer')::integer = p_choices[i + 1] then
      right_count := right_count + 1;
    else
      wrong := wrong || to_jsonb(i);
      if (t.points -> (quiz -> i ->> 'point')::integer ->> 'covered') = 'false' then
        missed := true;
      end if;
    end if;
  end loop;

  update public.relay_turns set score = right_count, passed = right_count >= 2 where id = t.id;
  if right_count >= 2 and r.chapter + 1 >= r.chapters then
    outcome := 'done';
    update public.relays set stage = 'done', updated_at = now() where id = r.id;
  elsif right_count >= 2 then
    outcome := 'teach';
    update public.relays set chapter = r.chapter + 1, teacher = listener,
      stage = 'explain', updated_at = now() where id = r.id;
  elsif missed then
    outcome := 'again';
    update public.relays set stage = 'explain', updated_at = now() where id = r.id;
  else
    outcome := 'listen';
  end if;
  return jsonb_build_object('score', right_count, 'wrong', wrong, 'outcome', outcome);
end;
$$;

revoke all on function public.start_relay(text, integer, uuid),
  public.explain_relay(uuid, text, jsonb, jsonb, jsonb), public.relay_quiz(uuid),
  public.answer_relay(uuid, integer[]) from public, anon;
grant execute on function public.start_relay(text, integer, uuid),
  public.explain_relay(uuid, text, jsonb, jsonb, jsonb), public.relay_quiz(uuid),
  public.answer_relay(uuid, integer[]) to authenticated;

commit;
