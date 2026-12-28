-- Accounts people can look after themselves, profiles that only the right
-- people can open, and links that make two people friends. It only adds things,
-- so the app that is live now keeps working. Run it before the new code.

begin;

-- Changes your own username. Guests get one by making an account first.
-- "guest_" marks a guest everywhere in the app, so nobody can choose it.
create function public.change_username(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_name !~ '^[A-Za-z0-9_]{3,20}$' or p_name ~* '^guest_' then
    raise exception 'shape' using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users u
    where u.id = auth.uid() and not coalesce(u.is_anonymous, false)) then
    raise exception 'needs an account' using errcode = '42501';
  end if;
  -- Someone else's name breaks the unique index: error 23505.
  update public.profiles set username = p_name where id = auth.uid();
end;
$$;

-- Deletes your own account. Everything that belongs to it goes too.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

-- Your own card and reading habit, in one question.
create function public.my_card() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) - 'id' - 'role' - 'created_at' - 'about'
    || jsonb_build_object('moment', h.moment, 'minutes', h.minutes)
  from public.profiles p
  left join public.reading_habits h on h.user_id = p.id
  where p.id = auth.uid();
$$;

-- Your friends and requests. What someone says about themselves comes with
-- them only once you are friends.
create function public.my_friends() returns table (
  id uuid, username text, display_name text, emblem text, frame text, ink text,
  card_made_at timestamptz, genres text[], motto text, state text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.emblem, p.frame, p.ink, p.card_made_at,
    case when f.status = 'accepted' then p.genres else '{}' end,
    case when f.status = 'accepted' then p.motto else '' end,
    case when f.status = 'accepted' then 'friend'
      when f.requester = auth.uid() then 'asked' else 'asking' end
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by f.created_at;
$$;

-- Someone's profile. Everyone sees the name and the cover. The rest opens for
-- friends, or for all when they chose "public". Null when there is nobody.
create function public.reader_profile(p_reader uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
      'id', p.id, 'username', p.username, 'display_name', p.display_name,
      'emblem', p.emblem, 'frame', p.frame, 'ink', p.ink,
      'card_made_at', p.card_made_at, 'state', f.state, 'open', o.open)
    || case when o.open then jsonb_build_object(
      'genres', p.genres, 'quirks', p.quirks, 'motto', p.motto,
      'beloved_book', p.beloved_book,
      'likes', coalesce((select jsonb_agg(l.book order by l.created_at desc)
        from public.likes l where l.user_id = p.id), '[]'))
    else '{}' end
  from public.profiles p
  left join lateral (
    select case when f.status = 'accepted' then 'friend'
      when f.requester = auth.uid() then 'asked' else 'asking' end as state
    from public.friendships f
    where (f.requester, f.addressee) in ((auth.uid(), p.id), (p.id, auth.uid()))
  ) f on true
  cross join lateral (
    select p.id = auth.uid() or coalesce(f.state = 'friend', false)
      or exists (select 1 from public.profile_settings s
        where s.user_id = p.id and s.visibility = 'public') as open
  ) o
  where p.id = p_reader and auth.uid() is not null;
$$;

-- Links that make two people friends. Whoever shares one has already said yes.
create table public.friend_links (
  code text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 20),
  user_id uuid not null references public.profiles (id) on delete cascade,
  made_at timestamptz not null default now()
);
create index friend_links_user on public.friend_links (user_id, made_at desc);
alter table public.friend_links enable row level security;
-- Only the functions below reach it.
revoke all on public.friend_links from anon, authenticated;

-- Your link. A new one each day, and each works for a week.
create function public.my_friend_link() returns text
language plpgsql security definer set search_path = '' as $$
declare found_code text;
begin
  if auth.uid() is null then return null; end if;
  delete from public.friend_links
    where user_id = auth.uid() and made_at < now() - interval '7 days';
  select code into found_code from public.friend_links
    where user_id = auth.uid() and made_at > now() - interval '1 day'
    order by made_at desc limit 1;
  if found_code is null then
    insert into public.friend_links (user_id) values (auth.uid())
      returning code into found_code;
  end if;
  return found_code;
end;
$$;

-- Who a link is from: a name and a cover. Works before logging in.
create function public.friend_link_from(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'username', p.username,
    'display_name', p.display_name, 'emblem', p.emblem, 'frame', p.frame,
    'ink', p.ink, 'card_made_at', p.card_made_at)
  from public.friend_links l join public.profiles p on p.id = l.user_id
  where l.code = p_code and l.made_at > now() - interval '7 days';
$$;

-- Makes you friends with whoever shared the link. Says whether you are now.
create function public.use_friend_link(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid;
begin
  select user_id into them from public.friend_links
    where code = p_code and made_at > now() - interval '7 days';
  if me is null or them is null or them = me then return false; end if;
  update public.friendships set status = 'accepted'
    where (requester, addressee) in ((me, them), (them, me)) and status = 'pending';
  insert into public.friendships (requester, addressee, status)
    values (them, me, 'accepted') on conflict do nothing;
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['change_username(text)', 'delete_account()', 'my_card()',
    'my_friends()', 'reader_profile(uuid)', 'my_friend_link()',
    'friend_link_from(text)', 'use_friend_link(text)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
grant execute on function public.friend_link_from(text) to anon;

commit;
