-- Run this only after the new code is live. The older app reads these columns
-- itself, and its cards would come up empty.
--
-- What people say about themselves can no longer be read straight from the
-- table. my_card, my_friends and reader_profile decide who may see it.
revoke select on public.profiles from authenticated;
grant select (id, username, role, created_at, display_name, about, emblem, frame, ink,
  card_made_at) on public.profiles to authenticated;
