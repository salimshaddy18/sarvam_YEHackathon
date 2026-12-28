-- How many people visit, counted by us. Each browser gets a random number of
-- its own. No name, address, device or place is kept.

begin;

create table private.visits (
  day date not null,
  visitor uuid not null,
  place text not null check (place in ('app', 'page')),
  views integer not null default 1,
  primary key (day, visitor, place)
);
alter table private.visits enable row level security;
revoke all on private.visits from public, anon, authenticated;

-- Only our server counts, so nobody can make the numbers up from a browser.
create function public.count_visit(p_key text, p_visitor uuid, p_place text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.may_save(p_key) or p_visitor is null then return; end if;
  insert into private.visits as v (day, visitor, place)
    values ((now() at time zone 'Asia/Kolkata')::date, p_visitor, p_place)
    on conflict (day, visitor, place) do update set views = v.views + 1
    where v.views < 1000;
end;
$$;
revoke all on function public.count_visit(text, uuid, text) from public;
grant execute on function public.count_visit(text, uuid, text) to anon, authenticated;

-- The numbers, for whoever has the key: today, the last 7 days, ever, and day by day.
create function public.visit_counts(p_key text, p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.may_save(p_key) then return null; end if;
  return jsonb_build_object(
    'places', (select jsonb_object_agg(p.place, (select jsonb_build_object(
        'today', count(distinct v.visitor) filter (where v.day = today),
        'todayViews', coalesce(sum(v.views) filter (where v.day = today), 0),
        'week', count(distinct v.visitor) filter (where v.day > today - 7),
        'weekViews', coalesce(sum(v.views) filter (where v.day > today - 7), 0),
        'ever', count(distinct v.visitor),
        'everViews', coalesce(sum(v.views), 0))
      from private.visits v where v.place = p.place))
      from (values ('app'), ('page')) p (place)),
    'days', (select jsonb_agg(jsonb_build_object('day', d.day::date,
        'app', (select count(*) from private.visits v where v.day = d.day::date and v.place = 'app'),
        'page', (select count(*) from private.visits v where v.day = d.day::date and v.place = 'page'))
        order by d.day desc)
      from generate_series(today - (least(greatest(p_days, 1), 90) - 1), today, interval '1 day') d (day)),
    'people', (select jsonb_build_object(
        'guests', count(*) filter (where u.is_anonymous),
        'accounts', count(*) filter (where not u.is_anonymous)) from auth.users u),
    'readers', (select count(distinct r.user_id) from public.reading_days r));
end;
$$;
revoke all on function public.visit_counts(text, integer) from public;
grant execute on function public.visit_counts(text, integer) to anon, authenticated;

commit;
