-- Book Hunt (called scribble in the code) and the room chat. Run after 20261226140000_battle_rooms.sql.
--
-- A game's five rounds are timetabled when the host starts it, so the clock
-- here decides what each player sees and nobody has to move the game along.
-- Titles stay in the private schema: players see them only after a round.

begin;

create extension if not exists fuzzystrmatch with schema extensions;

create table private.scribble_authors (
  slug text primary key,
  -- The name in each app language: {"en": …, "hi": …, "mr": …, "ta": …}
  names jsonb not null
);
create table private.scribble_titles (
  id integer generated always as identity primary key,
  author text not null references private.scribble_authors (slug) on delete cascade,
  title text not null,
  -- Every accepted spelling, as book_key() writes it.
  keys text[] not null
);
create index scribble_titles_author_key on private.scribble_titles (author);

alter table public.rooms add column seconds integer not null default 10
  check (seconds in (10, 20, 30));
-- True when players type the books. Otherwise they pick them from eight.
alter table public.rooms add column typing boolean not null default false;

create table public.rounds (
  room_id uuid not null references public.rooms (id) on delete cascade,
  number integer not null check (number between 1 and 5),
  author text not null references private.scribble_authors (slug),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- The books to pick from: four by the author, four by others. Null when typing.
  choices text[],
  primary key (room_id, number)
);

create table public.answers (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  number integer not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 80),
  -- Null when it is not one of the author's books.
  title_id integer references private.scribble_titles (id) on delete cascade,
  foreign key (room_id, number) references public.rounds (room_id, number) on delete cascade,
  -- The same book counts once for each player, and so does the same mistake.
  unique (room_id, number, user_id, title_id),
  unique (room_id, number, user_id, text)
);

create table public.room_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  created_at timestamptz not null default now()
);
create index room_messages_room_key on public.room_messages (room_id, id);

alter table public.rounds enable row level security;
alter table public.answers enable row level security;
alter table public.room_messages enable row level security;
revoke all on public.rounds, public.answers, public.room_messages from anon, authenticated;

-- "The Time-Machine!" and "time machine" both become "timemachine".
create function private.book_key(title text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(lower(normalize(title, NFD)), '[\u0300-\u036f\u093c\u200b-\u200d]', '', 'g'),
      '^\s*(the|a|an)\s+|\s+and\s+|&', '', 'g'),
    '[\s!-/:-@\[-`{-~\u2018-\u201d\u2013\u2014\u2026\u0964]', '', 'g');
$$;

-- The author's book that an answer means, or null. Longer titles may have more
-- typing mistakes. The closest spelling wins, so "Richard II" is not "III".
create function private.find_title(p_author text, p_answer text) returns integer
language sql stable set search_path = '' as $$
  select t.id
  from private.scribble_titles t, unnest(t.keys) k,
    lateral (select private.book_key(p_answer) as said) a,
    lateral (select extensions.levenshtein(a.said, k) as wrong) d
  where t.author = p_author and a.said <> ''
    and d.wrong <= case when length(k) < 5 then 0 when length(k) < 9 then 1
      when length(k) < 15 then 2 else 3 end
  order by d.wrong, t.id
  limit 1;
$$;

-- Eight books in a random order: four by the author, four by other people. The
-- author's come from the top of their list, where the well-known ones are.
create function private.scribble_choices(p_author text) returns text[]
language sql volatile set search_path = '' as $$
  select array_agg(title order by random()) from (
    (select title from (select title from private.scribble_titles
        where author = p_author order by id limit 12) known
      order by random() limit 4)
    union all
    (select title from (select distinct o.title from private.scribble_titles o
        where o.author <> p_author and not exists (
          select 1 from private.scribble_titles t
          where t.author = p_author and t.keys && o.keys)) others
      order by random() limit 4)
  ) mixed;
$$;

-- Returns 'ok', 'noRoom', 'notHost', 'roomStarted' or 'needFriends'.
create function public.start_scribble(p_code text, p_seconds integer, p_typing boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  lead constant interval := '4 seconds';
  pause constant interval := '7 seconds';
  play constant interval := make_interval(secs => p_seconds);
begin
  select * into room from public.rooms where code = p_code and game = 'scribble' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  if (select count(*) from public.room_players where room_id = room.id) < 2 then
    return 'needFriends';
  end if;

  delete from public.rounds where room_id = room.id;
  insert into public.rounds (room_id, number, author, starts_at, ends_at, choices)
    select room.id, n, slug,
      now() + lead + (n - 1) * (play + pause),
      now() + lead + (n - 1) * (play + pause) + play,
      case when not p_typing then private.scribble_choices(slug) end
    from (select slug, row_number() over (order by random()) as n
          from private.scribble_authors) picked
    where n <= 5;
  update public.rooms set status = 'playing', seconds = p_seconds, typing = p_typing
    where id = room.id;
  return 'ok';
end;
$$;

-- Returns 'right', 'wrong', 'again' (already said) or 'late'. An answer may
-- arrive one second after the end, to be fair to slow connections.
create function public.answer_scribble(p_code text, p_round integer, p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  round public.rounds;
  said constant text := left(btrim(p_text), 80);
  found_title integer;
begin
  select n.* into round from public.rounds n
    join public.rooms r on r.id = n.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and n.number = p_round;
  if not found or now() < round.starts_at or now() > round.ends_at + interval '1 second' then
    return 'late';
  end if;
  if said = '' or (select count(*) from public.answers
      where room_id = round.room_id and number = p_round and user_id = auth.uid()) >= 40 then
    return 'wrong';
  end if;
  if round.choices is null then
    found_title := private.find_title(round.author, said);
  elsif said = any(round.choices) then
    select id into found_title from private.scribble_titles
      where author = round.author and title = said;
  else
    return 'wrong';
  end if;
  insert into public.answers (room_id, number, user_id, text, title_id)
    values (round.room_id, p_round, auth.uid(), said, found_title)
    on conflict do nothing;
  if not found then return 'again'; end if;
  return case when found_title is null then 'wrong' else 'right' end;
end;
$$;

-- People talk before and after a game, not during one, when it would give
-- answers away. Returns whether the message was sent.
create function public.send_room_message(p_code text, p_text text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  said constant text := left(btrim(p_text), 300);
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found or room.status = 'playing' or said = '' then return false; end if;
  if (select count(*) from public.room_messages where room_id = room.id
      and user_id = auth.uid() and created_at > now() - interval '10 seconds') >= 8 then
    return false;
  end if;
  insert into public.room_messages (room_id, user_id, text) values (room.id, auth.uid(), said);
  return true;
end;
$$;

-- As before, but friends may also join between two games.
create or replace function public.join_room(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  -- The lock makes two people wait their turn for the last seat.
  select * into room from public.rooms where code = p_code for update;
  if not found then return 'noRoom'; end if;
  if exists (select 1 from public.room_players
             where room_id = room.id and user_id = auth.uid()) then
    return 'ok';
  end if;
  if room.status = 'playing' then return 'roomStarted'; end if;
  if (select count(*) from public.room_players where room_id = room.id)
     >= private.room_seats(room.game) then
    return 'roomFull';
  end if;
  insert into public.room_players (room_id, user_id) values (room.id, auth.uid());
  return 'ok';
end;
$$;

-- The round being played. Titles are included only once it is over.
create function private.scribble_round(p_room uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  round public.rounds;
  phase text;
  next_at timestamptz;
begin
  select * into round from public.rounds
    where room_id = p_room and starts_at <= now() order by number desc limit 1;
  if not found then
    select * into round from public.rounds where room_id = p_room and number = 1;
    phase := 'ready';
    next_at := round.starts_at;
  elsif now() <= round.ends_at + interval '1 second' then
    phase := 'play';
    next_at := round.ends_at + interval '1 second';
  else
    phase := 'reveal';
    next_at := round.ends_at + interval '7 seconds';
  end if;

  return jsonb_build_object(
    'number', round.number,
    'of', 5,
    'phase', phase,
    'endsAt', floor(extract(epoch from round.ends_at) * 1000),
    'changesAt', floor(extract(epoch from next_at) * 1000),
    'author', case when phase <> 'ready' then
      (select names from private.scribble_authors where slug = round.author) end,
    'choices', case when phase <> 'ready' then to_jsonb(round.choices) end,
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object('text', a.text, 'right', a.title_id is not null) order by a.id)
      from public.answers a
      where a.room_id = p_room and a.number = round.number and a.user_id = auth.uid()
    ), '[]'),
    'named', case when phase = 'reveal' then coalesce((
      select jsonb_agg(jsonb_build_object('title', x.title, 'by', x.by) order by x.first)
      from (select t.title, jsonb_agg(a.user_id order by a.id) as by, min(a.id) as first
            from public.answers a join private.scribble_titles t on t.id = a.title_id
            where a.room_id = p_room and a.number = round.number
            group by t.id, t.title) x
    ), '[]') else '[]' end,
    'missed', case when phase = 'reveal' then coalesce((
      select jsonb_agg(x.title) from (
        select t.title from private.scribble_titles t
        where t.author = round.author
          and (round.choices is null or t.title = any(round.choices))
          and not exists (
          select 1 from public.answers a where a.title_id = t.id
            and a.room_id = p_room and a.number = round.number)
        order by t.id limit 5) x
    ), '[]') else '[]' end
  );
end;
$$;

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
begin
  select r.* into room from public.rooms r
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code;
  if not found then return null; end if;

  update public.room_players set seen_at = now()
    where room_id = room.id and user_id = auth.uid()
      and seen_at < now() - interval '5 seconds';

  -- The last round has been shown, so the game is over.
  if room.status = 'playing' and now() > (
      select max(ends_at) + interval '7 seconds' from public.rounds where room_id = room.id) then
    update public.rooms set status = 'finished' where id = room.id;
    room.status := 'finished';
  end if;

  return jsonb_build_object(
    'code', room.code,
    'game', room.game,
    'status', room.status,
    'seconds', room.seconds,
    'typing', room.typing,
    'seats', private.room_seats(room.game),
    'now', floor(extract(epoch from now()) * 1000),
    'round', case when room.status = 'playing' then private.scribble_round(room.id) end,
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id,
        'username', f.username,
        'name', f.display_name,
        'host', p.user_id = room.host,
        'me', p.user_id = auth.uid(),
        'here', p.user_id = auth.uid() or p.seen_at > now() - interval '20 seconds',
        -- A wrong pick costs 5, or tapping every book would win.
        'score', (select greatest(0, 10 * count(a.title_id)
            - case when room.typing then 0 else 5 end * count(*) filter (where a.title_id is null))
          from public.answers a
          where a.room_id = room.id and a.user_id = p.user_id)
      ) order by p.joined_at, p.user_id)
      from public.room_players p join public.profiles f on f.id = p.user_id
      where p.room_id = room.id
    ),
    -- Sent whole each time. Ask for new ones only if rooms ever get this busy.
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'text', m.text,
        'me', m.user_id = auth.uid(), 'username', f.username, 'name', f.display_name) order by m.id)
      from (select * from public.room_messages where room_id = room.id
            order by id desc limit 50) m
      join public.profiles f on f.id = m.user_id
    ), '[]')
  );
end;
$$;

revoke all on function private.book_key(text), private.find_title(text, text),
  private.scribble_choices(text),
  private.scribble_round(uuid) from public;
revoke all on function public.start_scribble(text, integer, boolean),
  public.answer_scribble(text, integer, text), public.send_room_message(text, text)
  from public, anon;
grant execute on function public.start_scribble(text, integer, boolean),
  public.answer_scribble(text, integer, text), public.send_room_message(text, text)
  to authenticated;

-- The authors. "@" starts one: slug; English; Hindi; Marathi; Tamil. Each line
-- below it is a book, then "=" and any other names people may type for it.
do $load$
declare
  line text;
  parts text[];
  who text;
begin
  foreach line in array string_to_array($books$
@tagore; Rabindranath Tagore; रवीन्द्रनाथ ठाकुर; रवींद्रनाथ टागोर; இரவீந்திரநாத் தாகூர்
Gitanjali = Song Offerings = गीतांजलि = गीतांजली = கீதாஞ்சலி
Gora = गोरा = கோரா
The Home and the World = Ghare Baire = घरे बाइरे = घर और बाहर
Chokher Bali = Binodini = A Grain of Sand = चोखेर बाली = आँख की किरकिरी
The Post Office = Dak Ghar = डाकघर
Kabuliwala = The Kabuliwala = काबुलीवाला = காபூலிவாலா
The Hungry Stones = Hungry Stones and Other Stories = Kshudhita Pashan
Shesher Kabita = The Last Poem = Farewell Song = शेषेर कविता
The Gardener
Stray Birds
The Crescent Moon
Fruit-Gathering
Sadhana = साधना
Nationalism
Red Oleanders = Raktakarabi
Chitra = Chitrangada = चित्रांगदा
The Religion of Man
My Reminiscences = Jibansmriti
The Wreck = Noukadubi = Naukadubi = The Boat Wreck = नौका डूबी
Chaturanga = Quartet
Yogayog = Jogajog = Relationships
Four Chapters = Char Adhyay
@premchand; Munshi Premchand; मुंशी प्रेमचंद; मुन्शी प्रेमचंद; முன்ஷி பிரேம்சந்த்
Godan = Godaan = The Gift of a Cow = गोदान = கோதான்
Gaban = Ghaban = गबन = ग़बन
Nirmala = निर्मला = நிர்மலா
Karmabhoomi = Karmabhumi = कर्मभूमि
Rangbhoomi = Rangabhumi = रंगभूमि
Sevasadan = Bazaar-e-Husn = सेवासदन = சேவாசதன்
Premashram = प्रेमाश्रम
Kayakalp = कायाकल्प
Pratigya = प्रतिज्ञा
Vardaan = Vardan = वरदान
Mansarovar = मानसरोवर
Idgah = Eidgah = ईदगाह
Kafan = The Shroud = कफ़न = कफन
Shatranj Ke Khiladi = The Chess Players = शतरंज के खिलाड़ी
Poos Ki Raat = पूस की रात
Bade Ghar Ki Beti = बड़े घर की बेटी
Panch Parmeshwar = पंच परमेश्वर
Namak Ka Daroga = नमक का दारोगा = नमक का दरोगा
Mangalsutra = मंगलसूत्र
@r-k-narayan; R. K. Narayan; आर. के. नारायण; आर. के. नारायण; ஆர். கே. நாராயண்
Malgudi Days = मालगुडी डेज़ = मालगुडी की कहानियाँ = மால்குடி டேஸ்
The Guide = गाइड = வழிகாட்டி
Swami and Friends = Swami = स्वामी और उसके दोस्त = சுவாமியும் நண்பர்களும்
The English Teacher = Grateful to Life and Death
The Bachelor of Arts
The Dark Room
Mr Sampath = The Printer of Malgudi = Mr Sampath The Printer of Malgudi
The Financial Expert
Waiting for the Mahatma
The Man-Eater of Malgudi
The Vendor of Sweets
The Painter of Signs
A Tiger for Malgudi
Talkative Man
The World of Nagaraj
The Grandmother's Tale
My Days
Under the Banyan Tree = Under the Banyan Tree and Other Stories
An Astrologer's Day = An Astrologer's Day and Other Stories
@ruskin-bond; Ruskin Bond; रस्किन बॉन्ड; रस्किन बाँड; ரஸ்கின் பாண்ட்
The Room on the Roof
The Blue Umbrella = नीली छतरी
A Flight of Pigeons
Vagrants in the Valley
Delhi Is Not Far
Our Trees Still Grow in Dehra
The Night Train at Deoli
Time Stops at Shamli
Angry River
The Cherry Tree
Rusty the Boy from the Hills = Rusty
Rain in the Mountains
Scenes from a Writer's Life
Roads to Mussoorie
Lone Fox Dancing
Susanna's Seven Husbands
The Sensualist
A Season of Ghosts
Landour Days
@chetan-bhagat; Chetan Bhagat; चेतन भगत; चेतन भगत; சேத்தன் பகத்
Five Point Someone = 5 Point Someone = फाइव पॉइंट समवन
2 States = Two States = टू स्टेट्स
The 3 Mistakes of My Life = The Three Mistakes of My Life = 3 Mistakes
Half Girlfriend = हाफ गर्लफ्रेंड
One Night at the Call Center = One Night @ the Call Center = One Night at the Call Centre
Revolution 2020 = Revolution Twenty20
One Indian Girl
The Girl in Room 105
One Arranged Murder
400 Days = Four Hundred Days
What Young India Wants
Making India Awesome
India Positive
11 Rules for Life = Eleven Rules for Life
@sudha-murty; Sudha Murty; सुधा मूर्ति; सुधा मूर्ती; சுதா மூர்த்தி
Wise and Otherwise
How I Taught My Grandmother to Read
Three Thousand Stitches = 3000 Stitches
Grandma's Bag of Stories
Dollar Bahu = डॉलर बहू
Mahashweta = महाश्वेता
Gently Falls the Bakula
The Magic Drum
The Old Man and His God
The Day I Stopped Drinking Milk
House of Cards
Here, There and Everywhere
The Mother I Never Knew
Something Happened on the Way to Heaven
The Bird with Golden Wings
The Serpent's Revenge
The Man from the Egg
The Upside-Down King
The Magic of the Lost Temple
Grandparents' Bag of Stories
@arundhati-roy; Arundhati Roy; अरुंधति रॉय; अरुंधती रॉय; அருந்ததி ராய்
The God of Small Things = मामूली चीज़ों का देवता = சின்ன விஷயங்களின் கடவுள்
The Ministry of Utmost Happiness = அபார மகிழ்ச்சியின் அமைச்சகம்
The Algebra of Infinite Justice
Walking with the Comrades
Listening to Grasshoppers = Field Notes on Democracy
Broken Republic
Capitalism: A Ghost Story = Capitalism
Azadi = आज़ादी
My Seditious Heart
Mother Mary Comes to Me
The End of Imagination
An Ordinary Person's Guide to Empire
@salman-rushdie; Salman Rushdie; सलमान रुश्दी; सलमान रश्दी; சல்மான் ருஷ்டி
Midnight's Children = आधी रात की संतानें = நள்ளிரவின் குழந்தைகள்
The Satanic Verses
Haroun and the Sea of Stories
Shame
The Moor's Last Sigh
The Ground Beneath Her Feet
Fury
Shalimar the Clown
The Enchantress of Florence
Luka and the Fire of Life
Joseph Anton
The Golden House
Quichotte
Victory City
Knife
Grimus
East, West
Two Years Eight Months and Twenty-Eight Nights
@amitav-ghosh; Amitav Ghosh; अमिताभ घोष; अमिताव घोष; அமிதவ் கோஷ்
The Shadow Lines
The Glass Palace
The Hungry Tide
Sea of Poppies
River of Smoke
Flood of Fire
The Calcutta Chromosome
The Circle of Reason
In an Antique Land
Gun Island
The Great Derangement
The Nutmeg's Curse
Jungle Nama
Smoke and Ashes
@kalidasa; Kalidasa; कालिदास; कालिदास; காளிதாசர்
Shakuntala = Abhijnanashakuntalam = Abhigyan Shakuntalam = Sakuntala = अभिज्ञानशाकुन्तलम् = अभिज्ञान शाकुंतलम = शकुंतला = शाकुंतल = சாகுந்தலம் = சகுந்தலை
Meghaduta = Meghdoot = Meghadutam = The Cloud Messenger = मेघदूत = मेघदूतम् = மேகதூதம்
Raghuvamsha = Raghuvamsa = Raghuvansh = Raghuvamsham = रघुवंश = रघुवंशम् = இரகுவம்சம் = ரகுவம்சம்
Kumarasambhava = Kumarsambhav = Kumarasambhavam = कुमारसंभव = कुमारसंभवम् = குமாரசம்பவம்
Ritusamhara = Ritusamhar = Ritusamharam = ऋतुसंहार = ऋतुसंहारम् = ருதுசம்ஹாரம்
Malavikagnimitram = Malavika and Agnimitra = मालविकाग्निमित्रम् = मालविकाग्निमित्र
Vikramorvashiyam = Vikramorvasiyam = विक्रमोर्वशीयम् = विक्रमोर्वशीय
@bachchan; Harivansh Rai Bachchan; हरिवंश राय बच्चन; हरिवंशराय बच्चन; ஹரிவன்ஷ் ராய் பச்சன்
Madhushala = मधुशाला
Madhubala = मधुबाला
Madhukalash = मधुकलश
Nisha Nimantran = निशा निमंत्रण
Kya Bhooloon Kya Yaad Karoon = Kya Bhulu Kya Yaad Karu = क्या भूलूँ क्या याद करूँ
Need Ka Nirman Phir = Neer Ka Nirman Phir = नीड़ का निर्माण फिर
Basere Se Door = बसेरे से दूर
Dashdwar Se Sopan Tak = दशद्वार से सोपान तक
@khandekar; V. S. Khandekar; वि. स. खांडेकर; वि. स. खांडेकर; வி. ஸ. காண்டேகர்
Yayati = ययाति = ययाती = யயாதி
Amrutvel = अमृतवेल
Kraunchvadh = क्रौंचवध = கிரௌஞ்ச வதம்
Ulka = उल्का
Don Dhruv = दोन ध्रुव
Hirva Chafa = हिरवा चाफा
Ashru = अश्रू
Rikama Devhara = रिकामा देव्हारा
Sukhacha Shodh = सुखाचा शोध
Kanchanmrug = कांचनमृग
@pu-la-deshpande; P. L. Deshpande; पु. ल. देशपांडे; पु. ल. देशपांडे; பு. ல. தேஷ்பாண்டே
Vyakti Ani Valli = व्यक्ती आणि वल्ली
Batatyachi Chal = बटाट्याची चाळ
Asa Mi Asami = असा मी असामी
Apurvai = Apoorvai = अपूर्वाई
Purvarang = पूर्वरंग
Tujhe Ahe Tujpashi = तुझे आहे तुजपाशी
Ti Phulrani = Ti Fulrani = ती फुलराणी
Gangot = Ganagot = गणगोत
Hasavnuk = हसवणूक
Golaberij = गोळाबेरीज
Varyavarchi Varat = वाऱ्यावरची वरात
@kalki; Kalki Krishnamurthy; कल्कि कृष्णमूर्ति; कल्की कृष्णमूर्ती; கல்கி கிருஷ்ணமூர்த்தி
Ponniyin Selvan = The Son of Ponni = பொன்னியின் செல்வன் = पोन्नियिन सेल्वन
Sivagamiyin Sapatham = Sivakamiyin Sabatham = சிவகாமியின் சபதம்
Parthiban Kanavu = பார்த்திபன் கனவு
Alai Osai = அலை ஓசை
Thyaga Bhoomi = Thyagabhoomi = தியாக பூமி
Kalvanin Kadhali = கள்வனின் காதலி
Solaimalai Ilavarasi = சோலைமலை இளவரசி
Magudapathi = Makudapathi = மகுடபதி
@shakespeare; William Shakespeare; विलियम शेक्सपियर; विल्यम शेक्सपिअर; வில்லியம் ஷேக்ஸ்பியர்
Romeo and Juliet = रोमियो और जूलियट = रोमिओ आणि ज्युलिएट = ரோமியோ ஜூலியட்
Hamlet = हैमलेट = हॅम्लेट = ஹாம்லெட்
Macbeth = मैकबेथ = मॅकबेथ = மேக்பெத்
Othello = ओथेलो = ऑथेल्लो = ஒத்தெல்லோ
King Lear = किंग लियर = लियर राजा
Julius Caesar = जूलियस सीज़र = ज्युलियस सीझर = ஜூலியஸ் சீசர்
The Merchant of Venice = वेनिस का सौदागर = வெனிஸ் வணிகன்
A Midsummer Night's Dream = Midsummer Nights Dream
The Tempest
Twelfth Night
As You Like It
Much Ado About Nothing
The Taming of the Shrew
The Comedy of Errors
Antony and Cleopatra
Richard II
Richard III
Henry IV = Henry IV Part 1 = Henry IV Part 2
Henry V
Henry VI
Henry VIII
Coriolanus
Timon of Athens
Titus Andronicus
Troilus and Cressida
Cymbeline
The Winter's Tale
Measure for Measure
All's Well That Ends Well
Love's Labour's Lost
The Merry Wives of Windsor
The Two Gentlemen of Verona
Pericles = Pericles Prince of Tyre
King John
The Sonnets = Sonnets
@dickens; Charles Dickens; चार्ल्स डिकेंस; चार्ल्स डिकन्स; சார்லஸ் டிக்கன்ஸ்
Oliver Twist = ओलिवर ट्विस्ट = ऑलिव्हर ट्विस्ट = ஆலிவர் ட்விஸ்ட்
A Christmas Carol
Great Expectations
A Tale of Two Cities = Tale of 2 Cities
David Copperfield = डेविड कॉपरफील्ड
Hard Times
Bleak House
Little Dorrit
Nicholas Nickleby
The Pickwick Papers
The Old Curiosity Shop
Barnaby Rudge
Martin Chuzzlewit
Dombey and Son
Our Mutual Friend
The Mystery of Edwin Drood = Edwin Drood
@austen; Jane Austen; जेन ऑस्टेन; जेन ऑस्टिन; ஜேன் ஆஸ்டின்
Pride and Prejudice
Sense and Sensibility
Emma = एम्मा = எம்மா
Persuasion
Mansfield Park
Northanger Abbey
Lady Susan
Sanditon
The Watsons
Love and Freindship = Love and Friendship
@h-g-wells; H. G. Wells; एच. जी. वेल्स; एच. जी. वेल्स; எச். ஜி. வெல்ஸ்
The Time Machine
The War of the Worlds
The Invisible Man = अदृश्य मानव = अदृश्य माणूस
The Island of Doctor Moreau = The Island of Dr Moreau
The First Men in the Moon
The Food of the Gods
When the Sleeper Wakes = The Sleeper Awakes
In the Days of the Comet
The War in the Air
Tono-Bungay
Kipps
Ann Veronica
The History of Mr Polly
The Shape of Things to Come
The Country of the Blind
@verne; Jules Verne; जूल्स वर्न; ज्यूल्स व्हर्न; ஜூல்ஸ் வெர்ன்
Twenty Thousand Leagues Under the Seas = 20000 Leagues Under the Sea = Twenty Thousand Leagues Under the Sea = 20000 Leagues = Twenty Thousand Leagues
Around the World in Eighty Days = Around the World in 80 Days = अस्सी दिन में दुनिया की सैर = ऐंशी दिवसांत जगाची सफर
Journey to the Center of the Earth = Journey to the Centre of the Earth
The Mysterious Island
From the Earth to the Moon
Around the Moon
Five Weeks in a Balloon
In Search of the Castaways = The Children of Captain Grant = Captain Grants Children
Michael Strogoff
Off on a Comet
The Begum's Fortune = The Begums Millions
The Steam House
Robur the Conqueror
Master of the World
The Lighthouse at the End of the World
Paris in the Twentieth Century
Dick Sand = A Captain at Fifteen
@conan-doyle; Arthur Conan Doyle; आर्थर कॉनन डॉयल; आर्थर कॉनन डॉयल; ஆர்தர் கோனன் டாயில்
The Adventures of Sherlock Holmes = Sherlock Holmes = शर्लक होम्स = शेरलॉक होम्स = ஷெர்லாக் ஹோம்ஸ்
A Study in Scarlet
The Sign of the Four = The Sign of Four = Sign of 4
The Hound of the Baskervilles
The Valley of Fear
The Memoirs of Sherlock Holmes
The Return of Sherlock Holmes
His Last Bow
The Case-Book of Sherlock Holmes
The Lost World
The Poison Belt
The White Company
Sir Nigel
Micah Clarke
The Land of Mist
@christie; Agatha Christie; अगाथा क्रिस्टी; अगाथा ख्रिस्ती; அகதா கிறிஸ்டி
Murder on the Orient Express = Orient Express
And Then There Were None
Death on the Nile
The Murder of Roger Ackroyd
The ABC Murders
The Mysterious Affair at Styles
The Murder at the Vicarage
The Body in the Library
Five Little Pigs = Murder in Retrospect
Evil Under the Sun
Murder in Mesopotamia
Peril at End House
Crooked House
Endless Night
The Secret Adversary
The Murder on the Links
A Murder Is Announced
4.50 from Paddington = 450 from Paddington
The Mousetrap
Curtain
Cards on the Table
Appointment with Death
Sparkling Cyanide
Hallowe'en Party
The Big Four
The Moving Finger
A Pocket Full of Rye
Elephants Can Remember
Sleeping Murder
Third Girl
@rowling; J. K. Rowling; जे. के. रोलिंग; जे. के. रोलिंग; ஜே. கே. ரோலிங்
Harry Potter and the Philosopher's Stone = Harry Potter and the Sorcerer's Stone = Philosophers Stone = Sorcerers Stone = Harry Potter 1 = Harry Potter = हैरी पॉटर और पारस पत्थर = हॅरी पॉटर आणि परीस
Harry Potter and the Chamber of Secrets = Chamber of Secrets = Harry Potter 2 = हैरी पॉटर और रहस्यमयी तहखाना
Harry Potter and the Prisoner of Azkaban = Prisoner of Azkaban = Harry Potter 3 = हैरी पॉटर और अज़्काबान का क़ैदी
Harry Potter and the Goblet of Fire = Goblet of Fire = Harry Potter 4 = हैरी पॉटर और आग का प्याला
Harry Potter and the Order of the Phoenix = Order of the Phoenix = Harry Potter 5 = हैरी पॉटर और मायापंछी का समूह
Harry Potter and the Half-Blood Prince = Half-Blood Prince = Harry Potter 6 = हैरी पॉटर और हाफ़ ब्लड प्रिंस
Harry Potter and the Deathly Hallows = Deathly Hallows = Harry Potter 7 = हैरी पॉटर और मौत के तोहफ़े
Fantastic Beasts and Where to Find Them = Fantastic Beasts
Quidditch Through the Ages
The Tales of Beedle the Bard = Beedle the Bard
The Casual Vacancy
The Ickabog
The Christmas Pig
The Cuckoo's Calling
The Silkworm
Career of Evil
Lethal White
Troubled Blood
The Ink Black Heart
The Running Grave
@orwell; George Orwell; जॉर्ज ऑरवेल; जॉर्ज ऑरवेल; ஜார்ஜ் ஆர்வெல்
1984 = Nineteen Eighty-Four
Animal Farm = एनिमल फार्म = ॲनिमल फार्म = விலங்குப் பண்ணை
Homage to Catalonia
Burmese Days
Down and Out in Paris and London
The Road to Wigan Pier
Keep the Aspidistra Flying
Coming Up for Air
A Clergyman's Daughter
Shooting an Elephant
@twain; Mark Twain; मार्क ट्वेन; मार्क ट्वेन; மார்க் ட்வைன்
The Adventures of Tom Sawyer = Tom Sawyer = टॉम सॉयर = டாம் சாயர்
Adventures of Huckleberry Finn = Huckleberry Finn = Huck Finn = हकलबेरी फिन = ஹக்கிள்பெரி ஃபின்
The Prince and the Pauper = राजा और रंक
A Connecticut Yankee in King Arthur's Court = Connecticut Yankee
Life on the Mississippi
The Innocents Abroad
Roughing It
Pudd'nhead Wilson
The Gilded Age
A Tramp Abroad
Following the Equator
Tom Sawyer Abroad
Tom Sawyer, Detective
The Mysterious Stranger
Personal Recollections of Joan of Arc = Joan of Arc
@kipling; Rudyard Kipling; रुडयार्ड किपलिंग; रुडयार्ड किपलिंग; ருட்யார்ட் கிப்ளிங்
The Jungle Book = जंगल बुक = द जंगल बुक = ஜங்கிள் புக்
The Second Jungle Book
Kim = किम = கிம்
Just So Stories
Captains Courageous
Puck of Pook's Hill
Rewards and Fairies
Stalky & Co = Stalky and Co
Plain Tales from the Hills
The Light That Failed
The Man Who Would Be King
Barrack-Room Ballads
Soldiers Three
@tolkien; J. R. R. Tolkien; जे. आर. आर. टॉल्किन; जे. आर. आर. टॉल्किन; ஜே. ஆர். ஆர். டோல்கீன்
The Hobbit = हॉबिट = ஹாபிட்
The Lord of the Rings = Lord of the Rings = LOTR
The Fellowship of the Ring
The Two Towers
The Return of the King
The Silmarillion
Unfinished Tales
The Children of Húrin
Beren and Lúthien
The Fall of Gondolin
Farmer Giles of Ham
Smith of Wootton Major
Roverandom
The Adventures of Tom Bombadil
Leaf by Niggle
Mr. Bliss
Letters from Father Christmas = The Father Christmas Letters
@dahl; Roald Dahl; रोआल्ड डाल; रोआल्ड डाल; ரோல்ட் டால்
Charlie and the Chocolate Factory = चार्ली और चॉकलेट फैक्ट्री
Charlie and the Great Glass Elevator
Matilda = मटिल्डा = மட்டில்டா
The BFG = The Big Friendly Giant
The Witches
The Twits
James and the Giant Peach
Fantastic Mr Fox
Danny, the Champion of the World
George's Marvellous Medicine = Georges Marvelous Medicine
Esio Trot
The Magic Finger
The Enormous Crocodile
The Giraffe and the Pelly and Me
The Minpins
Boy
Going Solo
Revolting Rhymes
Dirty Beasts
Skin = Skin and Other Stories
@blyton; Enid Blyton; एनिड ब्लाइटन; एनिड ब्लायटन; எனிட் பிளைட்டன்
The Famous Five = Famous Five = Five on a Treasure Island
The Secret Seven = Secret Seven
Noddy = Noddy Goes to Toyland
Malory Towers = First Term at Malory Towers
St. Clare's = The Twins at St Clares
The Magic Faraway Tree
The Enchanted Wood
The Folk of the Faraway Tree
The Adventures of the Wishing-Chair = The Wishing Chair
The Naughtiest Girl in the School = The Naughtiest Girl
The Island of Adventure
The Castle of Adventure
The Valley of Adventure
The Secret Island
The Five Find-Outers = The Mystery of the Burnt Cottage
Five Go Adventuring Again
Five Run Away Together
The Children of Cherry Tree Farm
@dan-brown; Dan Brown; डैन ब्राउन; डॅन ब्राउन; டான் பிரவுன்
The Da Vinci Code = द दा विंची कोड = दा विंची कोड = டாவின்சி கோட்
Angels & Demons = Angels and Demons
Inferno
Origin
The Lost Symbol
Digital Fortress
Deception Point
The Secret of Secrets
Wild Symphony
@coelho; Paulo Coelho; पाउलो कोएल्हो; पाउलो कोएलो; பாலோ கொயலோ
The Alchemist = अल्केमिस्ट = द अल्केमिस्ट = ரசவாதி
Eleven Minutes = 11 Minutes
Veronika Decides to Die
Brida
The Pilgrimage
The Zahir
The Devil and Miss Prym
The Valkyries
By the River Piedra I Sat Down and Wept
The Fifth Mountain
Like the Flowing River
The Witch of Portobello
The Winner Stands Alone
Aleph
Manuscript Found in Accra
Adultery
The Spy
Hippie
The Archer
@hemingway; Ernest Hemingway; अर्नेस्ट हेमिंग्वे; अर्नेस्ट हेमिंग्वे; எர்னஸ்ட் ஹெமிங்வே
The Old Man and the Sea = बूढ़ा और समुद्र = एका कोळियाने = கடலும் கிழவனும்
A Farewell to Arms = போரே நீ போ
For Whom the Bell Tolls
The Sun Also Rises = Fiesta
A Moveable Feast
To Have and Have Not
Across the River and into the Trees
Islands in the Stream
The Garden of Eden
Death in the Afternoon
Green Hills of Africa
In Our Time
Men Without Women
The Snows of Kilimanjaro
True at First Light
@tolstoy; Leo Tolstoy; लियो टॉल्स्टॉय; लिओ टॉल्स्टॉय; லியோ டால்ஸ்டாய்
War and Peace = युद्ध और शांति = युद्ध आणि शांतता = போரும் அமைதியும் = போரும் வாழ்வும்
Anna Karenina = आन्ना कारेनिना = अन्ना कारेनिना = அன்னா கரேனினா
The Death of Ivan Ilyich
Resurrection = पुनरुत्थान = புத்துயிர்ப்பு
The Kreutzer Sonata
Hadji Murat = Hadji Murad
The Cossacks
Childhood
Boyhood
Youth
A Confession = Confession
The Kingdom of God Is Within You
Family Happiness
Master and Man
How Much Land Does a Man Need
What Is Art
@dostoevsky; Fyodor Dostoevsky; फ़्योदोर दोस्तोएव्स्की; फ्योदोर दस्तयेवस्की; ஃபியோதர் தஸ்தயேவ்ஸ்கி
Crime and Punishment = अपराध और दंड = गुन्हा आणि शिक्षा = குற்றமும் தண்டனையும்
The Brothers Karamazov = Brothers Karamazov = करमाज़ोव बंधु = கரமசோவ் சகோதரர்கள்
The Idiot = बौड़म = அசடன்
White Nights = வெண்ணிற இரவுகள்
Notes from Underground = Notes from the Underground
Demons = The Possessed = The Devils
The Gambler = சூதாடி
Poor Folk = Poor People
The Double
The House of the Dead
Humiliated and Insulted
The Adolescent = A Raw Youth
The Eternal Husband
Netochka Nezvanova
The Dream of a Ridiculous Man
@stevenson; Robert Louis Stevenson; रॉबर्ट लुई स्टीवेंसन; रॉबर्ट लुई स्टीव्हन्सन; ராபர்ட் லூயிஸ் ஸ்டீவன்சன்
Treasure Island = खजाने वाला टापू = खजिन्याचे बेट = புதையல் தீவு
Strange Case of Dr Jekyll and Mr Hyde = Dr Jekyll and Mr Hyde = Jekyll and Hyde
Kidnapped
Catriona
The Black Arrow
The Master of Ballantrae
A Child's Garden of Verses
Travels with a Donkey in the Cévennes = Travels with a Donkey
New Arabian Nights
Weir of Hermiston
The Wrong Box
The Silverado Squatters
An Inland Voyage
Prince Otto
@wilde; Oscar Wilde; ऑस्कर वाइल्ड; ऑस्कर वाइल्ड; ஆஸ்கார் வைல்ட்
The Picture of Dorian Gray = Dorian Gray
The Importance of Being Earnest = The Importance of Being Ernest
The Happy Prince = The Happy Prince and Other Tales = सुखी राजकुमार = மகிழ்ச்சியான இளவரசன்
The Selfish Giant
An Ideal Husband
Lady Windermere's Fan
A Woman of No Importance
Salome
De Profundis
The Ballad of Reading Gaol
The Canterville Ghost
The Nightingale and the Rose
A House of Pomegranates
Lord Arthur Savile's Crime
@stephen-king; Stephen King; स्टीफ़न किंग; स्टीफन किंग; ஸ்டீஃபன் கிங்
It
The Shining
Carrie
Misery
Pet Sematary = Pet Cemetery
The Stand
Salem's Lot
Cujo
Christine
Firestarter
The Dead Zone
The Green Mile
11/22/63
Doctor Sleep
Mr. Mercedes
The Outsider
The Institute
Under the Dome
Dolores Claiborne
Gerald's Game
Insomnia
Bag of Bones
The Gunslinger = The Dark Tower
Billy Summers
Fairy Tale
Holly
$books$, chr(10)) loop
    continue when btrim(line) = '';
    if line like '@%' then
      parts := regexp_split_to_array(btrim(substr(line, 2)), '\s*;\s*');
      who := parts[1];
      insert into private.scribble_authors values (who, jsonb_build_object(
        'en', parts[2], 'hi', parts[3], 'mr', parts[4], 'ta', parts[5]));
    else
      parts := regexp_split_to_array(btrim(line), '\s*=\s*');
      insert into private.scribble_titles (author, title, keys)
        select who, parts[1], array_agg(distinct private.book_key(name)) from unnest(parts) name;
    end if;
  end loop;
end;
$load$;

commit;
