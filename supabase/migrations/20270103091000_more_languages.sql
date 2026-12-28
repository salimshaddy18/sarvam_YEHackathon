-- Bengali, Telugu, Gujarati, Kannada, Malayalam and Punjabi join the languages
-- a book, summary, translation, character or ending can be saved in. This only
-- widens the checks, so everything already saved stays as it is.

do $$
declare
  name text;
begin
  foreach name in array array[
    'author_books',
    'review_translations',
    'chapter_summaries',
    'book_characters',
    'my_endings'
  ] loop
    execute format(
      'alter table public.%I drop constraint %I, add constraint %I check (language in (''en'', ''hi'', ''mr'', ''ta'', ''bn'', ''te'', ''gu'', ''kn'', ''ml'', ''pa''))',
      name, name || '_language_check', name || '_language_check'
    );
  end loop;
end $$;
