-- People can also review books that BookedIn does not have, and write their own
-- ending for them. Those go by Open Library's name, such as OL17930368W.
-- Everything already saved still fits.
alter table public.reviews drop constraint reviews_book_check,
  add constraint reviews_book_check check (book ~ '^([a-z-]{1,60}|OL[0-9]{1,12}W)$');
alter table public.my_endings drop constraint my_endings_book_check,
  add constraint my_endings_book_check check (book ~ '^([a-z0-9-]{1,100}|OL[0-9]{1,12}W)$');
