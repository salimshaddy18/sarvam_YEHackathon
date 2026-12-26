-- With a link to profiles here, the API sees two ways from a book to a person,
-- the author and the friends, and refuses "author_books with profiles". Link to
-- the account instead, which is the same id.

begin;

alter table public.book_shares drop constraint book_shares_user_id_fkey;
alter table public.book_shares add constraint book_shares_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete cascade;
notify pgrst, 'reload schema';

commit;
