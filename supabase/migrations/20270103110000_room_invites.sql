-- Invite a friend straight into a room, and tell people at once when a friend
-- asks for something. The free plan's Realtime carries only a knock on the
-- door, without any details. The app then asks for the news itself.

begin;

create table public.room_invites (
  room_id uuid not null references public.rooms (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  sender uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, receiver)
);
create index room_invites_receiver_key on public.room_invites (receiver);
create index room_invites_sender_key on public.room_invites (sender);
alter table public.room_invites enable row level security;
revoke all on public.room_invites from anon, authenticated;

-- Everyone listens to their own channel only. Nobody can send on one from the app.
create policy "People hear their own news" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) = 'person:' || (select auth.uid())::text);

-- News is a nicety. If it cannot be sent, the change it is about still counts.
create function private.knock(p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'news', 'person:' || p_person::text, true);
exception when others then
  raise warning 'knock failed: %', sqlerrm;
end;
$$;

-- A request, an answer, or an end: both people see it.
create function private.friendship_news() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  link public.friendships := case when tg_op = 'DELETE' then old else new end;
begin
  perform private.knock(link.requester);
  perform private.knock(link.addressee);
  return null;
end;
$$;
create trigger friendship_news after insert or update or delete on public.friendships
  for each row execute function private.friendship_news();

-- Whoever is in the room needs no invite any more, however they came in.
create function private.invite_used() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.room_invites where room_id = new.room_id and receiver = new.user_id;
  return null;
end;
$$;
create trigger invite_used after insert on public.room_players
  for each row execute function private.invite_used();

-- Only players of the room invite, and only their own friends. Asking the same
-- friend again within ten seconds does nothing new.
create function public.invite_friend(p_code text, p_friend uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  room uuid;
begin
  select r.id into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if room is null
    or not exists (select 1 from public.friendships f where f.status = 'accepted'
      and (f.requester, f.addressee) in ((auth.uid(), p_friend), (p_friend, auth.uid())))
    or exists (select 1 from public.room_players p where p.room_id = room and p.user_id = p_friend) then
    return false;
  end if;
  insert into public.room_invites as i (room_id, receiver, sender) values (room, p_friend, auth.uid())
    on conflict (room_id, receiver) do update set sender = excluded.sender, created_at = now()
    where i.created_at < now() - interval '10 seconds';
  if found then perform private.knock(p_friend); end if;
  return true;
end;
$$;

-- What waits for the caller: rooms they can still join, then friend requests.
create function public.my_news() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(n.item order by n.kind, n.at desc), '[]') from (
    select 1 as kind, i.created_at as at, jsonb_build_object('code', r.code, 'game', r.game,
      'at', i.created_at, 'id', p.id, 'name', p.display_name, 'username', p.username) as item
    from public.room_invites i
    join public.rooms r on r.id = i.room_id and r.status <> 'playing'
    join public.room_players s on s.room_id = i.room_id and s.user_id = i.sender
    join public.profiles p on p.id = i.sender
    where i.receiver = auth.uid() and i.created_at > now() - interval '30 minutes'
    union all
    select 2, f.created_at, jsonb_build_object(
      'at', f.created_at, 'id', p.id, 'name', p.display_name, 'username', p.username)
    from public.friendships f join public.profiles p on p.id = f.requester
    where f.addressee = auth.uid() and f.status = 'pending') n;
$$;

revoke all on function private.knock(uuid), private.friendship_news(), private.invite_used() from public;
revoke all on function public.invite_friend(text, uuid), public.my_news() from public, anon;
grant execute on function public.invite_friend(text, uuid), public.my_news() to authenticated;

commit;
