-- Reviews in other languages. Each is translated once, by the first person who
-- needs it, and then shown to everyone who uses the app in that language.

begin;

create table public.review_translations (
  -- A fingerprint of the review's words, so a changed review is translated anew.
  source text not null check (source ~ '^[0-9a-f]{32}$'),
  language text not null check (language in ('en', 'hi', 'mr', 'ta')),
  -- What the review was written in, such as 'en' or 'bn'.
  source_language text not null check (source_language ~ '^[a-z]{2,3}$'),
  text text not null check (char_length(text) between 1 and 4000),
  created_at timestamptz not null default now(),
  primary key (source, language)
);

alter table public.review_translations enable row level security;
revoke all on public.review_translations from anon, authenticated;
grant select on public.review_translations to authenticated;
create policy "Anyone logged in reads" on public.review_translations
  for select to authenticated using (true);

-- Only our server knows the key, so nobody can put words in another reader's
-- mouth. This is the key's fingerprint, not the key.
create function public.save_review_translation(
  p_key text, p_source text, p_language text, p_source_language text, p_text text
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null
    or encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
      <> 'e6727c44b8ab0f227b954ced995a7463db5a974a3b52f24b01d9aed047da9ba4'
  then
    return false;
  end if;
  insert into public.review_translations (source, language, source_language, text)
    values (p_source, p_language, p_source_language, p_text)
    on conflict do nothing;
  return true;
end;
$$;
revoke all on function public.save_review_translation from public, anon;
grant execute on function public.save_review_translation to authenticated;

-- When a review is changed or deleted, its translations go too.
create function private.forget_review_translations() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.review_translations
    where source = left(encode(sha256(convert_to(old.text, 'UTF8')), 'hex'), 32);
  return null;
end;
$$;
revoke all on function private.forget_review_translations from public, anon, authenticated;
create trigger forget_translations_when_deleted
  after delete on public.reviews
  for each row execute function private.forget_review_translations();
create trigger forget_translations_when_changed
  after update of text on public.reviews
  for each row when (old.text is distinct from new.text)
  execute function private.forget_review_translations();

commit;
