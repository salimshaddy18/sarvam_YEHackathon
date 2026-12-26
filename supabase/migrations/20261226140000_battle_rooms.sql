-- Person 1's tables: rooms, where friends gather to play a book game.
--
-- Nobody can read or write these tables directly. Everything goes through the
-- functions below, so a player cannot join a full room or change a score.

begin;

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  -- What friends type to join. It leaves out I, L, O, 0 and 1, which look alike.
  code text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{4}$'),
  game text not null check (game in ('scribble', 'topic', 'book')),
  host uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  created_at timestamptz not null default now()
);
create index rooms_host_key on public.rooms (host);

create table public.room_players (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default clock_timestamp(),
  -- Kept fresh while they have the room open.
  seen_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index room_players_user_key on public.room_players (user_id);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
revoke all on public.rooms, public.room_players from anon, authenticated;

create function private.room_seats(game text) returns integer
language sql immutable set search_path = '' as $$
  select case game when 'topic' then 2 else 8 end;
$$;

-- Opens a room with the caller as host. Returns its code.
create function public.create_room(p_game text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  loop
    select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '')
      into new_code from generate_series(1, 4);
    insert into public.rooms (code, game, host) values (new_code, p_game, auth.uid())
      on conflict (code) do nothing returning id into new_id;
    exit when new_id is not null;
  end loop;
  insert into public.room_players (room_id, user_id) values (new_id, auth.uid());
  return new_code;
end;
$$;

-- Returns 'ok', 'noRoom', 'roomStarted' or 'roomFull'.
create function public.join_room(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  -- The lock makes two people wait their turn for the last seat.
  select * into room from public.rooms where code = p_code for update;
  if not found then return 'noRoom'; end if;
  if exists (select 1 from public.room_players
             where room_id = room.id and user_id = auth.uid()) then
    return 'ok';
  end if;
  if room.status <> 'waiting' then return 'roomStarted'; end if;
  if (select count(*) from public.room_players where room_id = room.id)
     >= private.room_seats(room.game) then
    return 'roomFull';
  end if;
  insert into public.room_players (room_id, user_id) values (room.id, auth.uid());
  return 'ok';
end;
$$;

-- The next player becomes host. An empty room is deleted.
create function public.leave_room(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  next_host uuid;
begin
  select * into room from public.rooms where code = p_code for update;
  if not found then return; end if;
  delete from public.room_players where room_id = room.id and user_id = auth.uid();
  if not found then return; end if;
  select user_id into next_host from public.room_players
    where room_id = room.id order by joined_at, user_id limit 1;
  if next_host is null then
    delete from public.rooms where id = room.id;
  elsif room.host = auth.uid() then
    update public.rooms set host = next_host where id = room.id;
  end if;
end;
$$;

-- Everything the room screen shows. Null for anyone who is not in the room.
-- Asking also tells the others that the caller is still here.
create function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found then return null; end if;

  update public.room_players set seen_at = now()
    where room_id = room.id and user_id = auth.uid()
      and seen_at < now() - interval '5 seconds';

  return jsonb_build_object(
    'code', room.code,
    'game', room.game,
    'status', room.status,
    'seats', private.room_seats(room.game),
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id,
        'username', f.username,
        'name', f.display_name,
        'host', p.user_id = room.host,
        'me', p.user_id = auth.uid(),
        'here', p.user_id = auth.uid() or p.seen_at > now() - interval '20 seconds'
      ) order by p.joined_at, p.user_id)
      from public.room_players p join public.profiles f on f.id = p.user_id
      where p.room_id = room.id
    )
  );
end;
$$;

-- The rooms the caller can go back to, the newest first.
create function public.my_rooms() returns table (code text, game text, players bigint, seats integer)
language sql stable security definer set search_path = '' as $$
  select r.code, r.game,
    (select count(*) from public.room_players a where a.room_id = r.id),
    private.room_seats(r.game)
  from public.rooms r
  join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
  where r.status <> 'finished'
  order by p.joined_at desc
  limit 5;
$$;

revoke all on function private.room_seats(text) from public;
revoke all on function public.create_room(text), public.join_room(text),
  public.leave_room(text), public.room_state(text), public.my_rooms() from public, anon;
grant execute on function public.create_room(text), public.join_room(text),
  public.leave_room(text), public.room_state(text), public.my_rooms() to authenticated;

commit;
