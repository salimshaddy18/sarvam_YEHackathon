-- One profile per account. Emails stay in auth.users and are never shown.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  role text not null default 'reader' check (role in ('reader', 'author')),
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "Anyone logged in can see profiles"
  on public.profiles for select to authenticated using (true);

-- Where someone is in each book. The book is its slug in lib/books/data.ts.
create table public.reading_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book text not null check (book ~ '^[a-z-]{1,60}$'),
  page integer not null check (page >= 1),
  paragraph integer not null check (paragraph >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);

alter table public.reading_progress enable row level security;
revoke all on public.reading_progress from anon, authenticated;
grant select, insert, update on public.reading_progress to authenticated;
create policy "People see their own progress"
  on public.reading_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "People add their own progress"
  on public.reading_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "People change their own progress"
  on public.reading_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Every new account gets a profile. This schema is not reachable from the API.
create schema if not exists private;

create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, role)
  values (
    new.id,
    case when new.is_anonymous
      then 'guest_' || substr(replace(new.id::text, '-', ''), 1, 12)
      else new.raw_user_meta_data ->> 'username'
    end,
    case when new.raw_user_meta_data ->> 'role' = 'author'
      then 'author' else 'reader'
    end
  );
  return new;
end;
$$;
revoke all on function private.create_profile() from public;

create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

-- Lets the sign up form say that a username is taken. It answers only yes or no.
create function public.username_taken(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where lower(username) = lower(name));
$$;
revoke all on function public.username_taken(text) from public;
grant execute on function public.username_taken(text) to anon, authenticated;
