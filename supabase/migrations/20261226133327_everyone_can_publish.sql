-- Anyone with an account can publish, not only people who signed up as authors.
-- Guests still cannot: their login can be lost, and the book with it.

begin;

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
  if (select count(*) from public.author_books b where b.author_id = me) >= 20 then
    raise exception 'Too many books' using errcode = '54000';
  end if;
  insert into public.author_books
    (slug, author_id, title, blurb, genre, language, opening, pages, words, cover_width, cover_height)
  values ($1, me, btrim($2), btrim($3), $4, $5, $6, $7, $8, $10, $11);
  insert into public.author_book_texts (slug, text) values ($1, $9);
end;
$$;

drop policy "Authors add covers" on storage.objects;
create policy "Authors add covers" on storage.objects for insert to authenticated
  with check (bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));

commit;
