-- In a relay, the listener hears the recordings of whoever explained. Until now
-- only the teacher could, as "Voice notes can be heard" knows only the ones on
-- lines of a book. Nobody outside the relay hears them.
create policy "Relay partners hear the explanation" on storage.objects for select to authenticated
  using (bucket_id = 'voice-notes' and exists (
    select 1 from public.relay_turns t join public.relays r on r.id = t.relay_id
    where (select auth.uid()) in (r.creator, r.partner)
      and t.teacher::text = (storage.foldername(objects.name))[1]
      and t.clips @> jsonb_build_array(jsonb_build_object('id', storage.filename(objects.name)))
  ));
