-- One admin who can look after the whole app: people, books and what is written
-- about them. Every function here asks private.is_admin() first, so hiding the
-- dashboard is never what keeps others out.
--
-- An admin is made by hand, in the SQL editor, and never from the app:
--   insert into private.admins select id from public.profiles where username = '...';
--
-- Private books stay private. The admin sees how many there are, nothing more.

begin;

create table private.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  since timestamptz not null default now()
);
alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated;

-- What the admin did. Names are kept as text, as the person or book may be gone.
create table private.admin_log (
  id bigint generated always as identity primary key,
  admin text not null,
  action text not null,
  about text not null,
  at timestamptz not null default now()
);
alter table private.admin_log enable row level security;
revoke all on private.admin_log from public, anon, authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins a where a.user_id = auth.uid());
$$;
revoke all on function private.is_admin() from public, anon;
-- The storage rules below run as the person who asks.
grant execute on function private.is_admin() to authenticated;

create function private.need_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only for the admin' using errcode = '42501';
  end if;
end;
$$;

create function private.log_admin(p_action text, p_about text) returns void
language sql security definer set search_path = '' as $$
  insert into private.admin_log (admin, action, about)
    select p.username, p_action, left(coalesce(p_about, ''), 200)
    from public.profiles p where p.id = auth.uid();
$$;

create function public.am_i_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin();
$$;

-- Books the admin took off the library's shelves. Links to them still work, so
-- nobody loses a book halfway.
create table public.hidden_books (
  book text primary key check (char_length(book) <= 100)
);
alter table public.hidden_books enable row level security;
revoke all on public.hidden_books from anon, authenticated;
grant select on public.hidden_books to authenticated;
create policy "Anyone logged in reads" on public.hidden_books
  for select to authenticated using (true);

-- Who wrote a book that the admin added for someone else. Private books have
-- their own column for that.
alter table public.author_books add column credit text
  check (btrim(credit) <> '' and char_length(credit) <= 120);

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  perform private.need_admin();
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users u where not coalesce(u.is_anonymous, false)),
    'guests', (select count(*) from auth.users u where u.is_anonymous),
    'readers', (select count(distinct r.user_id) from public.reading_days r where r.day > today - 7),
    'published', (select count(*) from public.author_books b where not b.is_private),
    'private', (select count(*) from public.author_books b where b.is_private),
    'reviews', (select count(*) from public.reviews),
    'comments', (select count(*) from public.comments) + (select count(*) from public.voice_notes),
    'games', (select count(*) from public.battle_games),
    'days', (select jsonb_agg(jsonb_build_object('day', d.day::date,
        'visitors', (select count(distinct v.visitor) from private.visits v
          where v.day = d.day::date and v.place = 'app'),
        'joined', (select count(*) from auth.users u
          where (u.created_at at time zone 'Asia/Kolkata')::date = d.day::date),
        'readers', (select count(distinct r.user_id) from public.reading_days r
          where r.day = d.day::date))
        order by d.day desc)
      from generate_series(today - 6, today, interval '1 day') d (day)),
    'log', (select coalesce(jsonb_agg(to_jsonb(l) - 'id' order by l.id desc), '[]')
      from (select * from private.admin_log order by id desc limit 10) l));
end;
$$;

-- 25 people at a time, the newest first. One more tells that there is a next page.
create function public.admin_people(p_search text, p_offset integer)
returns table (id uuid, username text, display_name text, email text, guest boolean,
  admin boolean, blocked boolean, joined timestamptz, seen timestamptz,
  books bigint, words bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  wanted text := lower(btrim(coalesce(p_search, '')));
begin
  perform private.need_admin();
  return query
    select p.id, p.username::text, p.display_name::text, coalesce(u.email, '')::text,
      coalesce(u.is_anonymous, false),
      exists (select 1 from private.admins a where a.user_id = p.id),
      coalesce(u.banned_until > now(), false),
      u.created_at,
      greatest(u.last_sign_in_at,
        (select max(r.updated_at) from public.reading_progress r where r.user_id = p.id)),
      (select count(*) from public.reading_progress r where r.user_id = p.id),
      (select count(*) from public.reviews r where r.user_id = p.id)
        + (select count(*) from public.comments c where c.user_id = p.id)
        + (select count(*) from public.voice_notes v where v.user_id = p.id)
    from public.profiles p join auth.users u on u.id = p.id
    where wanted = '' or strpos(lower(p.username), wanted) > 0
      or strpos(lower(coalesce(p.display_name, '')), wanted) > 0
      or strpos(lower(coalesce(u.email, '')), wanted) > 0
    order by u.created_at desc, p.id
    limit 26 offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- The name of someone the admin may block or delete: anyone but an admin.
create function private.admin_target(p_user uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare found_name text;
begin
  perform private.need_admin();
  select p.username into found_name from public.profiles p
    where p.id = p_user
      and not exists (select 1 from private.admins a where a.user_id = p.id);
  if found_name is null then
    raise exception 'Not this person' using errcode = '42501';
  end if;
  return found_name;
end;
$$;

-- A blocked person cannot log in, and an open login ends within the hour.
create function public.admin_block(p_user uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare name text := private.admin_target(p_user);
begin
  update auth.users set banned_until =
    case when p_blocked then now() + interval '100 years' end where id = p_user;
  if p_blocked then delete from auth.sessions where user_id = p_user; end if;
  perform private.log_admin(case when p_blocked then 'block' else 'unblock' end, name);
end;
$$;

create function public.admin_delete_person(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare name text := private.admin_target(p_user);
begin
  delete from auth.users where id = p_user;
  perform private.log_admin('deletePerson', name);
end;
$$;

-- How often each book is opened, liked and reviewed. Numbers only.
create function public.admin_book_counts()
returns table (book text, readers bigint, likes bigint, reviews bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query
    select x.book, count(*) filter (where x.kind = 'r'), count(*) filter (where x.kind = 'l'),
      count(*) filter (where x.kind = 'w')
    from (
      select r.book, 'r' as kind from public.reading_progress r
      union all select l.book, 'l' from public.likes l
      union all select w.book, 'w' from public.reviews w
    ) x
    where not exists (select 1 from public.author_books b where b.slug = x.book and b.is_private)
    group by x.book;
end;
$$;

create function public.admin_hide_book(p_book text, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  if p_hidden then
    insert into public.hidden_books (book) values (p_book) on conflict do nothing;
  else
    delete from public.hidden_books where book = p_book;
  end if;
  perform private.log_admin(case when p_hidden then 'hide' else 'show' end,
    coalesce((select b.title from public.author_books b
      where b.slug = p_book and not b.is_private), p_book));
end;
$$;

-- Changes what stands on the cover and the book page. The text itself never
-- changes, because comments point at its lines.
create function public.admin_edit_book(p_slug text, p_title text, p_credit text,
  p_blurb text, p_genre text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin();
  update public.author_books set title = btrim(p_title), blurb = btrim(p_blurb),
    genre = p_genre, credit = nullif(btrim(coalesce(p_credit, '')), '')
    where slug = p_slug and not is_private;
  if not found then raise exception 'No such book' using errcode = '42501'; end if;
  perform private.log_admin('edit', btrim(p_title));
end;
$$;

-- Returns who published it, as the cover picture is kept under their id.
create function public.admin_delete_book(p_slug text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare gone public.author_books;
begin
  perform private.need_admin();
  delete from public.author_books where slug = p_slug and not is_private returning * into gone;
  if gone.slug is null then raise exception 'No such book' using errcode = '42501'; end if;
  delete from public.hidden_books where book = p_slug;
  perform private.log_admin('deleteBook', gone.title);
  return gone.author_id;
end;
$$;

-- What people wrote where others can read it, the newest first. Notes and
-- anything about a private book are left out.
create function public.admin_words(p_offset integer)
returns table (kind text, id text, user_id uuid, username text, book text,
  words text, rating integer, at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query
    select x.kind, x.id, x.user_id, p.username::text, x.book, x.words, x.rating, x.at
    from (
      select 'review' as kind, r.user_id::text || ' ' || r.book as id, r.user_id, r.book,
        r.text as words, r.rating::integer as rating, r.updated_at as at from public.reviews r
      union all
      select 'comment', c.id::text, c.user_id, c.book, c.text, null, c.created_at
        from public.comments c
      union all
      select 'voice', v.id::text, v.user_id, v.book, coalesce(v.transcript, ''), null, v.created_at
        from public.voice_notes v
    ) x join public.profiles p on p.id = x.user_id
    where not exists (select 1 from public.author_books b where b.slug = x.book and b.is_private)
    order by x.at desc, x.id
    limit 26 offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create function public.admin_delete_words(p_kind text, p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare writer uuid;
begin
  perform private.need_admin();
  if p_kind = 'review' then
    delete from public.reviews r where r.user_id::text || ' ' || r.book = p_id
      returning r.user_id into writer;
  elsif p_kind = 'comment' then
    delete from public.comments c where c.id::text = p_id returning c.user_id into writer;
  elsif p_kind = 'voice' then
    delete from public.voice_notes v where v.id::text = p_id returning v.user_id into writer;
  end if;
  if writer is null then raise exception 'Nothing there' using errcode = '42501'; end if;
  perform private.log_admin('deleteWords',
    (select p.username::text from public.profiles p where p.id = writer));
end;
$$;

-- The admin has no limit on books. The rest is as it was.
create or replace function public.publish_book(
  slug text, title text, blurb text, genre text, language text, opening text,
  pages integer, words integer, body text,
  cover_width integer default null, cover_height integer default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Only people with an account can publish' using errcode = '42501';
  end if;
  if not private.is_admin()
    and (select count(*) from public.author_books b
      where b.author_id = me and not b.is_private) >= 20 then
    raise exception 'Too many books' using errcode = '54000';
  end if;
  insert into public.author_books
    (slug, author_id, title, blurb, genre, language, opening, pages, words, cover_width, cover_height)
  values ($1, me, btrim($2), btrim($3), $4, $5, $6, $7, $8, $10, $11);
  insert into public.author_book_texts (slug, text) values ($1, $9);
end;
$$;

-- The pictures and recordings of what the admin removes.
create policy "The admin sees covers" on storage.objects for select to authenticated
  using (bucket_id = 'book-covers' and (select private.is_admin()));
create policy "The admin removes files" on storage.objects for delete to authenticated
  using (bucket_id in ('book-covers', 'voice-notes') and (select private.is_admin()));

do $$
declare f text;
begin
  foreach f in array array['need_admin()', 'log_admin(text, text)', 'admin_target(uuid)'] loop
    execute format('revoke all on function private.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['am_i_admin()', 'admin_overview()', 'admin_people(text, integer)',
    'admin_block(uuid, boolean)', 'admin_delete_person(uuid)', 'admin_book_counts()',
    'admin_hide_book(text, boolean)', 'admin_edit_book(text, text, text, text, text)',
    'admin_delete_book(text)', 'admin_words(integer)', 'admin_delete_words(text, text)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

commit;
