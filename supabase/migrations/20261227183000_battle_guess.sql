-- Guess the Book: everyone gets the same mystery book and one hard clue. A skip
-- or a wrong guess opens the next clue, and each clue costs points.
-- Run after 20261227150000_battle_say.sql.

begin;

alter table public.rooms drop constraint rooms_game_check;
alter table public.rooms add constraint rooms_game_check
  check (game in ('scribble', 'topic', 'guess', 'book'));

-- Three clues for each book, from hard to easy, in every language of the app.
-- The fourth is the author and the fifth the first letters of the title.
create table private.guess_books (
  title_id integer primary key references private.scribble_titles (id) on delete cascade,
  clues jsonb not null check (jsonb_array_length(clues) = 3)
);

create table public.guess_rounds (
  room_id uuid not null references public.rooms (id) on delete cascade,
  number integer not null check (number between 1 and 5),
  title_id integer not null references private.guess_books (title_id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  primary key (room_id, number)
);

-- Every guess and every skip. Each one opens the next clue.
create table public.guess_tries (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  number integer not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Null for a skip.
  title_id integer references private.scribble_titles (id) on delete cascade,
  points integer not null default 0,
  foreign key (room_id, number) references public.guess_rounds (room_id, number) on delete cascade,
  unique (room_id, number, user_id, title_id)
);
create index guess_tries_user_key on public.guess_tries (user_id);

alter table public.guess_rounds enable row level security;
alter table public.guess_tries enable row level security;
revoke all on public.guess_rounds, public.guess_tries from anon, authenticated;

-- How far each player is in each round: five clues at most, then it is over.
create function private.guess_results(p_room uuid)
  returns table (user_id uuid, number integer, clues integer, points integer, done boolean)
language sql stable set search_path = '' as $$
  select t.user_id, t.number,
    -- The right guess does not open another clue.
    least(5, count(*) + case when sum(t.points) > 0 then 0 else 1 end)::integer, sum(t.points)::integer,
    sum(t.points) > 0 or count(*) >= 5
  from public.guess_tries t where t.room_id = p_room group by t.user_id, t.number;
$$;

-- Returns 'ok' or the name of an error, like start_scribble.
create function public.start_guess(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  before integer[];
begin
  select * into room from public.rooms where code = p_code and game = 'guess' for update;
  if not found then return 'noRoom'; end if;
  if room.host is distinct from auth.uid() then return 'notHost'; end if;
  if room.status = 'playing' then return 'roomStarted'; end if;

  -- Five new books when they play again.
  select coalesce(array_agg(title_id), '{}') into before
    from public.guess_rounds where room_id = room.id;
  delete from public.guess_rounds where room_id = room.id;
  insert into public.guess_rounds (room_id, number, title_id, starts_at, ends_at)
    select room.id, n, title_id,
      now() + interval '5 seconds' + (n - 1) * interval '52 seconds',
      now() + interval '50 seconds' + (n - 1) * interval '52 seconds'
    from (select title_id, row_number() over (order by title_id = any(before), random()) as n
          from private.guess_books) picked
    where n <= 5;
  update public.rooms set status = 'playing' where id = room.id;
  return 'ok';
end;
$$;

-- One guess, or a skip when p_title is null. p_clues is how many clues the
-- player saw, so a double tap does not skip twice.
create function public.guess_book(p_code text, p_round integer, p_clues integer, p_title integer)
  returns text
language plpgsql security definer set search_path = '' as $$
declare
  round public.guess_rounds;
  tried integer;
  finished boolean;
  early interval;
begin
  select n.* into round from public.guess_rounds n
    join public.rooms r on r.id = n.room_id
    join public.room_players p on p.room_id = r.id and p.user_id = auth.uid()
    where r.code = p_code and n.number = p_round for update of n;
  if not found or now() < round.starts_at or now() > round.ends_at + interval '1 second' then
    return 'late';
  end if;
  select count(*), coalesce(sum(points), 0) > 0 or count(*) >= 5 into tried, finished
    from public.guess_tries
    where room_id = round.room_id and number = p_round and user_id = auth.uid();
  if finished then return 'late'; end if;
  if p_clues is distinct from tried + 1 then return 'again'; end if;
  if p_title is not null and (
      not exists (select 1 from private.scribble_titles where id = p_title)
      or exists (select 1 from public.guess_tries where room_id = round.room_id
        and number = p_round and user_id = auth.uid() and title_id = p_title)) then
    return 'again';
  end if;
  insert into public.guess_tries (room_id, number, user_id, title_id, points)
    values (round.room_id, p_round, auth.uid(), p_title,
      case when p_title = round.title_id
        then (50 - 10 * tried) * case when p_round = 5 then 2 else 1 end else 0 end);

  -- Everyone who is here is done: show the book a second from now.
  if not exists (
      select 1 from public.room_players p
      where p.room_id = round.room_id
        and (p.user_id = auth.uid() or p.seen_at > now() - interval '20 seconds')
        and not exists (select 1 from private.guess_results(round.room_id) g
          where g.number = p_round and g.user_id = p.user_id and g.done)) then
    early := round.ends_at - now();
    if early > interval '0' then
      update public.guess_rounds set ends_at = ends_at - early,
          starts_at = case when number > p_round then starts_at - early else starts_at end
        where room_id = round.room_id and number >= p_round;
    end if;
  end if;
  return case when p_title = round.title_id then 'right' else 'wrong' end;
end;
$$;

-- Ends the game once the last book has been shown, and saves the scores.
create function private.advance_guess(p_code text) returns void
language plpgsql set search_path = '' as $$
declare
  room public.rooms;
begin
  update public.rooms r set status = 'finished', last_game = gen_random_uuid()
    where r.code = p_code and r.game = 'guess' and r.status = 'playing'
      and now() > (select max(ends_at) + interval '7 seconds'
        from public.guess_rounds where room_id = r.id)
    returning * into room;
  if not found then return; end if;
  insert into public.battle_games (id, game, typing, players)
    select room.last_game, room.game, room.typing, count(*)
    from public.room_players where room_id = room.id;
  insert into public.battle_scores (game_id, user_id, score, won)
    select room.last_game, x.user_id, x.score, x.score > 0 and x.score = x.top and x.others > 0
    from (
      select p.user_id, coalesce(sum(g.points), 0) as score,
        max(coalesce(sum(g.points), 0)) over () as top, count(*) over () - 1 as others
      from public.room_players p
      left join private.guess_results(room.id) g on g.user_id = p.user_id
      where p.room_id = room.id group by p.user_id
    ) x
    join auth.users u on u.id = x.user_id
    where not coalesce(u.is_anonymous, false);
end;
$$;

create function private.guess_state(p_room uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  round public.guess_rounds;
  phase text;
  next_at timestamptz;
  seen integer;
  finished boolean;
  book private.scribble_titles;
  names jsonb;
begin
  select * into round from public.guess_rounds
    where room_id = p_room and starts_at <= now() order by number desc limit 1;
  if not found then
    select * into round from public.guess_rounds where room_id = p_room and number = 1;
    phase := 'ready';
    next_at := round.starts_at;
  elsif now() <= round.ends_at + interval '1 second' then
    phase := 'play';
    next_at := round.ends_at + interval '1 second';
  else
    phase := 'reveal';
    next_at := round.ends_at + interval '7 seconds';
  end if;
  select g.clues, g.done into seen, finished from private.guess_results(p_room) g
    where g.number = round.number and g.user_id = auth.uid();
  seen := coalesce(seen, 1);
  select * into book from private.scribble_titles where id = round.title_id;
  select a.names into names from private.scribble_authors a where a.slug = book.author;

  return jsonb_build_object(
    'number', round.number,
    'of', 5,
    'phase', phase,
    'endsAt', floor(extract(epoch from round.ends_at) * 1000),
    'changesAt', floor(extract(epoch from next_at) * 1000),
    -- Only the clues this player has opened.
    'clues', case when phase = 'ready' then '[]' else (
      select jsonb_agg(c.clue order by c.n) from (
        select n, clue from public.guess_rounds r
          join private.guess_books b on b.title_id = r.title_id,
          jsonb_array_elements(b.clues) with ordinality x (clue, n)
          where r.room_id = p_room and r.number = round.number
        union all select 4, names
        union all select 5, to_jsonb((
          select string_agg(left(w, 1) || repeat('_', length(w) - 1), ' ' order by i)
          from regexp_split_to_table(book.title, '\s+') with ordinality y (w, i)))
      ) c where c.n <= seen) end,
    'done', coalesce(finished, false),
    'tries', coalesce((
      select jsonb_agg(jsonb_build_object('title', t.title, 'points', x.points) order by x.id)
      from public.guess_tries x left join private.scribble_titles t on t.id = x.title_id
      where x.room_id = p_room and x.number = round.number and x.user_id = auth.uid()
    ), '[]'),
    'answer', case when phase = 'reveal' then
      jsonb_build_object('title', book.title, 'by', names) end
  );
end;
$$;

-- Every book people can search for: its names, and its author.
create function public.guess_titles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'keys', t.keys,
    'by', a.names) order by t.title)
  from private.scribble_titles t join private.scribble_authors a on a.slug = t.author;
$$;

create or replace function public.room_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb;
  room public.rooms;
  debate jsonb;
  guess jsonb;
begin
  perform private.advance_debate(p_code);
  perform private.advance_guess(p_code);
  state := private.room_base(p_code);
  if state is null then return null; end if;
  select * into room from public.rooms where code = p_code;
  if room.game = 'topic' then
    if room.status <> 'waiting' then debate := private.debate_state(room.id); end if;
    state := state || jsonb_build_object('round', null, 'players', (
      select jsonb_agg(p || jsonb_build_object('score',
        coalesce((debate->'verdict'->(p->>'id')->>'total')::integer, 0)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)));
  elsif room.game = 'guess' then
    if room.status = 'playing' then guess := private.guess_state(room.id); end if;
    state := state || jsonb_build_object('round', null, 'players', (
      select jsonb_agg(p || jsonb_build_object(
        'score', (select coalesce(sum(g.points), 0) from private.guess_results(room.id) g
          where g.user_id = (p->>'id')::uuid),
        -- This round only: how far they are, never what they guessed.
        'gained', coalesce(this.points, 0),
        'clues', coalesce(this.clues, 1),
        'done', coalesce(this.done, false)) order by n)
      from jsonb_array_elements(state->'players') with ordinality x (p, n)
      left join private.guess_results(room.id) this
        on this.user_id = (p->>'id')::uuid and this.number = (guess->>'number')::integer),
      'authors', case when room.status = 'finished' then coalesce((
        select jsonb_agg(distinct a.names->>'en') from public.guess_rounds r
          join private.scribble_titles t on t.id = r.title_id
          join private.scribble_authors a on a.slug = t.author
        where r.room_id = room.id), '[]') else '[]' end);
  end if;
  return state || jsonb_build_object('debate', debate, 'guess', guess, 'voice', room.voice,
    -- The caller's best score in this game. Null for guests.
    'best', case when room.status = 'finished' then (
      select jsonb_build_object('score', max(s.score), 'fresh',
        coalesce(max(s.score) filter (where g.id = room.last_game), 0)
          > coalesce(max(s.score) filter (where g.id <> room.last_game), 0))
      from public.battle_scores s join public.battle_games g on g.id = s.game_id
      where s.user_id = auth.uid() and g.game = room.game and g.typing = room.typing
      having count(*) > 0) end);
end;
$$;

create or replace function public.my_battles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- Nobody to beat alone, so those games only count for the best score.
    'played', count(*) filter (where g.players > 1),
    'won', count(*) filter (where s.won),
    'pick', max(s.score) filter (where g.game = 'scribble' and not g.typing),
    'type', max(s.score) filter (where g.game = 'scribble' and g.typing),
    'topic', max(s.score) filter (where g.game = 'topic'),
    'guess', max(s.score) filter (where g.game = 'guess'),
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('username', f.username, 'name', f.display_name,
        'mine', x.mine, 'theirs', x.theirs) order by x.latest desc)
      from (
        select b.user_id, count(*) filter (where a.score > b.score) as mine,
          count(*) filter (where b.score > a.score) as theirs, max(w.played_at) as latest
        from public.battle_scores a
        join public.battle_scores b on b.game_id = a.game_id and b.user_id <> a.user_id
        join public.battle_games w on w.id = a.game_id
        where a.user_id = auth.uid()
        group by b.user_id order by latest desc limit 5
      ) x join public.profiles f on f.id = x.user_id
    ), '[]'))
  from public.battle_scores s join public.battle_games g on g.id = s.game_id
  where s.user_id = auth.uid()
  having exists (select 1 from auth.users u
    where u.id = auth.uid() and not coalesce(u.is_anonymous, false));
$$;

revoke all on function private.guess_results(uuid), private.advance_guess(text),
  private.guess_state(uuid) from public;
revoke all on function public.start_guess(text), public.guess_titles(),
  public.guess_book(text, integer, integer, integer) from public, anon;
grant execute on function public.start_guess(text), public.guess_titles(),
  public.guess_book(text, integer, integer, integer) to authenticated;

-- The books. "@" starts one: author; title. The three lines below it are its
-- clues, from hard to easy: English | Hindi | Marathi | Tamil.
do $load$
declare
  line text;
  parts text[];
  book integer;
  clues jsonb;
begin
  foreach line in array string_to_array($clues$
@premchand; Godan
A poor man has one simple dream, and it costs him everything. | एक गरीब आदमी का एक छोटा-सा सपना, जो उसे बहुत महँगा पड़ता है। | एका गरीब माणसाचं एक साधं स्वप्न, जे त्याला फार महागात पडतं. | ஓர் ஏழையின் சின்னக் கனவு, அவர் வாழ்க்கையையே விலையாகக் கேட்கிறது.
A farmer sinks deeper into debt to moneylenders. | एक किसान साहूकारों के कर्ज़ में डूबता जाता है। | एक शेतकरी सावकारांच्या कर्जात बुडत जातो. | ஒரு விவசாயி வட்டிக்காரர்களின் கடனில் மூழ்கிக்கொண்டே போகிறார்.
Hori only wants a cow of his own. | होरी को बस अपनी एक गाय चाहिए। | होरीला फक्त स्वतःची एक गाय हवी असते. | ஹோரிக்கு வேண்டியது சொந்தமாக ஒரு பசு மட்டுமே.
@premchand; Idgah
A child has very little money and a big choice to make. | एक बच्चे के पास पैसे बहुत कम हैं और फ़ैसला बहुत बड़ा। | एका लहान मुलाकडे पैसे थोडे आहेत आणि निर्णय मोठा. | ஒரு சிறுவனிடம் இருப்பது கொஞ்சம் காசு, எடுக்க வேண்டியது பெரிய முடிவு.
At the fair, his friends buy toys and sweets. He does not. | मेले में दोस्त खिलौने और मिठाई लेते हैं, वह नहीं। | जत्रेत मित्र खेळणी आणि मिठाई घेतात, तो घेत नाही. | திருவிழாவில் நண்பர்கள் பொம்மையும் இனிப்பும் வாங்குகிறார்கள். அவன் வாங்கவில்லை.
Hamid brings home a pair of tongs for his grandmother. | हामिद अपनी दादी के लिए चिमटा लाता है। | हमीद आजीसाठी चिमटा घेऊन येतो. | ஹமீத் தன் பாட்டிக்கு ஓர் இடுக்கி வாங்கி வருகிறான்.
@tagore; Kabuliwala
A friendship between a small girl and a man far from home. | एक छोटी बच्ची और घर से दूर रहने वाले एक आदमी की दोस्ती। | एक छोटी मुलगी आणि घरापासून दूर असलेल्या माणसाची मैत्री. | ஒரு சிறுமிக்கும், வீட்டை விட்டுத் தொலைவில் வாழும் ஒருவருக்கும் நட்பு.
He sells dry fruit in the streets of Calcutta. | वह कलकत्ता की गलियों में मेवे बेचता है। | तो कलकत्त्याच्या गल्ल्यांत सुकामेवा विकतो. | அவர் கல்கத்தா தெருக்களில் உலர்பழங்கள் விற்கிறார்.
Little Mini reminds him of his own daughter in Afghanistan. | नन्ही मिनी में उसे अफ़ग़ानिस्तान में रहने वाली अपनी बेटी दिखती है। | छोट्या मिनीमध्ये त्याला अफगाणिस्तानातली आपली मुलगी दिसते. | சின்ன மினியைப் பார்க்கும்போது, ஆப்கானிஸ்தானில் இருக்கும் தன் மகள் நினைவு வருகிறது.
@tagore; Gitanjali
Not a story. These pages speak to someone greater than all of us. | यह कहानी नहीं है। इसके पन्ने हम सबसे बड़ी किसी शक्ति से बात करते हैं। | ही गोष्ट नाही. ही पानं आपल्या सर्वांहून मोठ्या कुणाशी तरी बोलतात. | இது கதை அல்ல. நம் எல்லோரையும் விடப் பெரிய ஒருவரிடம் பேசும் பக்கங்கள்.
A book of poems that read like prayers. | कविताओं की किताब, जो प्रार्थना जैसी लगती है। | प्रार्थनेसारख्या वाटणाऱ्या कवितांचं पुस्तक. | பிரார்த்தனை போல ஒலிக்கும் கவிதைகளின் தொகுப்பு.
It helped win the Nobel Prize in Literature in 1913. | 1913 के साहित्य के नोबेल पुरस्कार में इसका बड़ा हाथ था। | 1913 च्या साहित्याच्या नोबेल पुरस्कारात याचा मोठा वाटा होता. | 1913-ல் இலக்கியத்துக்கான நோபல் பரிசு கிடைக்க இது பெரிதும் காரணம்.
@r-k-narayan; Swami and Friends
A boy who would do anything to skip his homework. | एक लड़का, जो होमवर्क से बचने के लिए कुछ भी कर सकता है। | गृहपाठ टाळण्यासाठी काहीही करणारा एक मुलगा. | வீட்டுப்பாடத்திலிருந்து தப்ப எதையும் செய்யும் ஒரு சிறுவன்.
He and his gang start a cricket team in a small town. | वह अपनी टोली के साथ छोटे-से शहर में क्रिकेट टीम बनाता है। | तो आपल्या टोळीसोबत छोट्या गावात क्रिकेट संघ काढतो. | சின்ன ஊரில் தன் கூட்டத்தோடு ஒரு கிரிக்கெட் அணி தொடங்குகிறான்.
Rajam and Mani are his closest companions in Malgudi. | मालगुडी में राजम और मणि उसके सबसे करीबी साथी हैं। | मालगुडीत राजम आणि मणी त्याचे सगळ्यात जवळचे सोबती आहेत. | மால்குடியில் ராஜமும் மணியும் அவனுடைய நெருங்கிய தோழர்கள்.
@r-k-narayan; The Guide
People believe he is a holy man. He is not. | लोग उसे संत मानते हैं, पर वह संत है नहीं। | लोक त्याला संत मानतात, पण तो संत नसतो. | மக்கள் அவரைச் சாமியார் என்று நம்புகிறார்கள். அவர் அப்படி இல்லை.
Fresh out of jail, he is asked to fast until it rains. | जेल से छूटे आदमी को बारिश के लिए उपवास रखना पड़ता है। | तुरुंगातून सुटलेल्या माणसाला पावसासाठी उपवास करावा लागतो. | சிறையிலிருந்து வந்தவர், மழைக்காக உண்ணாவிரதம் இருக்க வேண்டியதாகிறது.
Raju once showed tourists around and made Rosie a famous dancer. | राजू कभी सैलानियों को घुमाता था, और उसने रोज़ी को मशहूर नर्तकी बनाया। | राजू आधी पर्यटकांना फिरवायचा, आणि त्याने रोझीला प्रसिद्ध नर्तकी केलं. | ராஜு முன்பு சுற்றுலாப் பயணிகளுக்கு ஊரைக் காட்டியவர், ரோஸியைப் புகழ்பெற்ற நடனக் கலைஞராக்கியவர்.
@ruskin-bond; The Blue Umbrella
A whole village envies a girl because of one pretty thing. | एक सुंदर चीज़ की वजह से पूरा गाँव एक लड़की से जलता है। | एका सुंदर वस्तूमुळे सगळं गाव एका मुलीचा हेवा करतं. | ஓர் அழகான பொருளால் ஊரே ஒரு சிறுமியைப் பார்த்துப் பொறாமைப்படுகிறது.
In the hills, she swaps her leopard-claw necklace for it. | पहाड़ों में वह उसके बदले तेंदुए के पंजे वाला अपना हार दे देती है। | डोंगरात ती त्याच्या बदल्यात बिबट्याच्या नखाची आपली माळ देते. | மலைக்கிராமத்தில், அதற்குப் பதிலாகத் தன் சிறுத்தை நகச் சங்கிலியைக் கொடுக்கிறாள்.
Ram Bharosa the shopkeeper wants it from Binya. | दुकानदार राम भरोसा बिन्या से उसे पाना चाहता है। | दुकानदार राम भरोसाला बिन्याकडून ती हवी असते. | கடைக்காரர் ராம் பரோசாவுக்குப் பின்யாவிடமிருந்து அது வேண்டும்.
@chetan-bhagat; 2 States
Falling in love was easy. The parents were not. | प्यार तो आसान था, माँ-बाप को मनाना नहीं। | प्रेमात पडणं सोपं होतं, आईवडिलांना पटवणं नाही. | காதலிப்பது எளிது. பெற்றோரைச் சம்மதிக்க வைப்பதுதான் கடினம்.
A Punjabi boy and a Tamil girl want to marry. | पंजाबी लड़का और तमिल लड़की शादी करना चाहते हैं। | पंजाबी मुलगा आणि तमिळ मुलीला लग्न करायचं आहे. | ஒரு பஞ்சாபி இளைஞனும் ஒரு தமிழ்ப் பெண்ணும் திருமணம் செய்ய விரும்புகிறார்கள்.
Krish and Ananya meet at IIM Ahmedabad. | कृष और अनन्या IIM अहमदाबाद में मिलते हैं। | क्रिश आणि अनन्या IIM अहमदाबादमध्ये भेटतात. | கிரிஷும் அனன்யாவும் IIM அகமதாபாத்தில் சந்திக்கிறார்கள்.
@arundhati-roy; The God of Small Things
One day in childhood changes two lives for ever. | बचपन का एक दिन दो ज़िंदगियाँ हमेशा के लिए बदल देता है। | लहानपणीचा एक दिवस दोन आयुष्यं कायमची बदलतो. | சிறுவயதில் ஒரு நாள், இரண்டு வாழ்க்கைகளை என்றென்றும் மாற்றுகிறது.
A family in Kerala, a river and a pickle factory. | केरल का एक परिवार, एक नदी और अचार का कारखाना। | केरळमधलं एक कुटुंब, एक नदी आणि लोणच्याचा कारखाना. | கேரளாவில் ஒரு குடும்பம், ஓர் ஆறு, ஓர் ஊறுகாய்த் தொழிற்சாலை.
The twins are Rahel and Estha. | जुड़वाँ बच्चों के नाम राहेल और एस्था हैं। | जुळ्यांची नावं राहेल आणि एस्था. | இரட்டையர்களின் பெயர் ராகேல், எஸ்தா.
@salman-rushdie; Midnight's Children
A man's life runs side by side with the life of his country. | एक आदमी की ज़िंदगी उसके देश के साथ-साथ चलती है। | एका माणसाचं आयुष्य त्याच्या देशासोबत चालतं. | ஒருவரின் வாழ்க்கை அவருடைய நாட்டின் வாழ்க்கையோடு சேர்ந்தே நடக்கிறது.
Those born in one special hour have magical powers. | एक खास घंटे में जन्म लेने वालों के पास जादुई शक्तियाँ हैं। | एका खास तासात जन्मलेल्यांकडे जादुई शक्ती असतात. | ஒரு குறிப்பிட்ட மணி நேரத்தில் பிறந்தவர்களுக்கு மந்திர சக்திகள் இருக்கின்றன.
Saleem Sinai is born as India becomes free in 1947. | सलीम सिनाई का जन्म 1947 में भारत की आज़ादी के साथ होता है। | सलीम सिनाईचा जन्म 1947 मध्ये भारत स्वतंत्र होताना होतो. | 1947-ல் இந்தியா விடுதலை பெறும் தருணத்தில் சலீம் சினாய் பிறக்கிறார்.
@kalidasa; Shakuntala
A great love is forgotten because of a curse. | एक श्राप की वजह से गहरा प्यार भुला दिया जाता है। | एका शापामुळे खोल प्रेम विसरलं जातं. | ஒரு சாபத்தால் ஆழமான காதல் மறந்துபோகிறது.
A lost ring turns up inside a fish. | खोई हुई अंगूठी मछली के पेट में मिलती है। | हरवलेली अंगठी माशाच्या पोटात सापडते. | தொலைந்த மோதிரம் ஒரு மீனின் வயிற்றில் கிடைக்கிறது.
King Dushyanta meets her in a forest hermitage. | राजा दुष्यंत उससे वन के आश्रम में मिलते हैं। | राजा दुष्यंत तिला वनातल्या आश्रमात भेटतो. | மன்னன் துஷ்யந்தன் அவளைக் காட்டு ஆசிரமத்தில் சந்திக்கிறான்.
@kalidasa; Meghaduta
Someone far from home sends a very unusual messenger. | घर से दूर कोई एक अनोखा दूत भेजता है। | घरापासून दूर असलेला कुणीतरी एक अनोखा दूत पाठवतो. | வீட்டை விட்டுத் தொலைவில் இருப்பவர், விசித்திரமான ஒரு தூதரை அனுப்புகிறார்.
A long poem about missing your wife when the rains begin. | बरसात शुरू होते ही पत्नी की याद में लिखी लंबी कविता। | पावसाळा सुरू होताच पत्नीच्या आठवणीत रचलेलं दीर्घ काव्य. | மழைக்காலம் தொடங்கும்போது மனைவியை நினைத்து ஏங்கும் நெடுங்கவிதை.
An exiled yaksha describes the way to Alaka. | निर्वासित यक्ष अलकापुरी का रास्ता बताता है। | हद्दपार झालेला यक्ष अलकानगरीचा रस्ता सांगतो. | நாடு கடத்தப்பட்ட யட்சன் அளகாபுரிக்கு வழி சொல்கிறான்.
@bachchan; Madhushala
A book you can sing, and many crowds did. | ऐसी किताब जिसे गाया जा सकता है, और महफ़िलों में खूब गाया गया। | गाता येईल असं पुस्तक, आणि मैफिलींत ते खूप गायलं गेलं. | பாடக்கூடிய ஒரு புத்தகம், பல சபைகளில் பாடப்பட்டதும்கூட.
Four-line verses where wine stands for life itself. | चार पंक्तियों के छंद, जिनमें शराब ज़िंदगी का रूप है। | चार ओळींची कडवी, ज्यांत मद्य म्हणजे जणू आयुष्य. | நான்கு வரிப் பாடல்கள், அதில் மது என்பது வாழ்க்கையின் உருவகம்.
Its poet's son is a film star with a famous deep voice. | इसके कवि का बेटा भारी आवाज़ वाला मशहूर फ़िल्मी सितारा है। | याच्या कवीचा मुलगा भारदस्त आवाजाचा प्रसिद्ध चित्रपट तारा आहे. | இதன் கவிஞரின் மகன், கம்பீரக் குரலுக்குப் பெயர்பெற்ற திரைப்பட நட்சத்திரம்.
@khandekar; Yayati
He has everything and is never satisfied. | उसके पास सब कुछ है, फिर भी मन नहीं भरता। | त्याच्याकडे सगळं आहे, तरी मन भरत नाही. | எல்லாம் இருந்தும் அவருக்குத் திருப்தியே இல்லை.
A curse makes a king old before his time. | श्राप से एक राजा समय से पहले बूढ़ा हो जाता है। | शापामुळे एक राजा अकाली म्हातारा होतो. | சாபத்தால் ஒரு மன்னர் இளமையிலேயே முதுமை அடைகிறார்.
He borrows his son Puru's youth. | वह अपने बेटे पुरु से उसकी जवानी माँग लेता है। | तो आपला मुलगा पुरूचं तारुण्य मागून घेतो. | அவர் தன் மகன் புருவின் இளமையைக் கடன் வாங்குகிறார்.
@kalki; Ponniyin Selvan
A traveller with a secret message rides into a royal plot. | गुप्त संदेश लिए एक मुसाफ़िर राजमहल की साज़िश में जा फँसता है। | गुप्त निरोप घेऊन निघालेला प्रवासी राजघराण्याच्या कटात सापडतो. | ரகசியச் செய்தியோடு செல்லும் ஒரு பயணி, அரண்மனைச் சதியில் சிக்குகிறான்.
Who will sit on the Chola throne? | चोल सिंहासन पर कौन बैठेगा? | चोळ सिंहासनावर कोण बसणार? | சோழ அரியணையில் யார் அமரப்போகிறார்?
Vandiyathevan, Kundavai and Nandini all play their part. | वंदियदेवन, कुंदवै और नंदिनी, सबकी अपनी चाल है। | वंदियदेवन, कुंदवै आणि नंदिनी, प्रत्येकाची आपली खेळी. | வந்தியத்தேவன், குந்தவை, நந்தினி ஆகியோர் இதில் வருகிறார்கள்.
@shakespeare; Romeo and Juliet
Two families hate each other. Their children do not. | दो परिवार एक-दूसरे से नफ़रत करते हैं, उनके बच्चे नहीं। | दोन घराणी एकमेकांचा द्वेष करतात, त्यांची मुलं नाही. | இரண்டு குடும்பங்களுக்குள் பகை. அவர்களின் பிள்ளைகளுக்குள் இல்லை.
A masked ball, a balcony and a secret wedding in Verona. | वेरोना में एक नक़ाबपोश जलसा, एक छज्जा और एक गुप्त शादी। | व्हेरोनात मुखवट्यांचा सोहळा, एक सज्जा आणि एक गुप्त लग्न. | வெரோனாவில் முகமூடி விருந்து, ஒரு மாடம், ஒரு ரகசியத் திருமணம்.
She is a Capulet and he is a Montague. | लड़की कैपुलेट घराने की है और लड़का मोंटेग्यू। | ती कॅप्युलेट घराण्याची आणि तो माँटेग्यू. | அவள் கேபுலெட் குடும்பம், அவன் மாண்டேகு குடும்பம்.
@shakespeare; Macbeth
A brave soldier hears what he will become, and cannot wait. | एक बहादुर सैनिक अपना भविष्य सुनता है, और उससे सब्र नहीं होता। | एक शूर सैनिक आपलं भविष्य ऐकतो, आणि त्याला धीर धरवत नाही. | ஒரு வீரன் தன் எதிர்காலத்தைக் கேட்கிறான், பொறுத்திருக்க முடியவில்லை.
Three witches, a murdered king and hands that never feel clean. | तीन चुड़ैलें, एक राजा की हत्या और हाथ जो कभी साफ़ नहीं लगते। | तीन चेटकिणी, एका राजाचा खून आणि कधीच स्वच्छ न वाटणारे हात. | மூன்று சூனியக்காரிகள், கொல்லப்பட்ட மன்னர், எவ்வளவு கழுவினாலும் சுத்தமாகாத கைகள்.
In Scotland, his wife pushes him to kill King Duncan. | स्कॉटलैंड में पत्नी उसे राजा डंकन को मारने के लिए उकसाती है। | स्कॉटलंडमध्ये बायको त्याला राजा डंकनला मारायला लावते. | ஸ்காட்லாந்தில், மன்னர் டங்கனைக் கொல்ல மனைவி அவனைத் தூண்டுகிறாள்.
@shakespeare; The Merchant of Venice
A loan is signed with a terrible promise. | एक कर्ज़ लिया जाता है, एक भयानक शर्त पर। | एका भयंकर अटीवर कर्ज घेतलं जातं. | பயங்கரமான ஒரு நிபந்தனையோடு கடன் வாங்கப்படுகிறது.
To win the bride, choose the right one of three caskets. | दुल्हन पाने के लिए तीन संदूकों में से सही वाला चुनना है। | वधू मिळवायला तीन पेट्यांतून योग्य पेटी निवडायची. | மணமகளைப் பெற, மூன்று பெட்டிகளில் சரியானதைத் தேர்ந்தெடுக்க வேண்டும்.
Shylock demands a pound of flesh. | शाइलॉक एक पाउंड मांस माँगता है। | शायलॉक एक पौंड मांस मागतो. | ஷைலாக் ஒரு பவுண்டு சதையைக் கேட்கிறார்.
@dickens; Oliver Twist
A hungry child asks one short question and shocks everyone. | एक भूखा बच्चा छोटा-सा सवाल पूछता है और सब दंग रह जाते हैं। | एक भुकेला मुलगा छोटासा प्रश्न विचारतो आणि सगळे थक्क होतात. | பசியோடு இருக்கும் சிறுவன் கேட்கும் ஒரு சின்னக் கேள்வி எல்லோரையும் அதிரவைக்கிறது.
An orphan runs away to London and falls in with young thieves. | एक अनाथ लंदन भागता है और छोटे चोरों के बीच जा पहुँचता है। | एक अनाथ मुलगा लंडनला पळतो आणि लहान चोरांच्या टोळीत सापडतो. | ஓர் அனாதைச் சிறுவன் லண்டனுக்கு ஓடி, சின்னத் திருடர்களிடம் சேர்கிறான்.
Fagin runs the gang and the Artful Dodger is his best pickpocket. | गिरोह फ़ेगिन का है, और आर्टफ़ुल डॉजर उसका सबसे तेज़ जेबकतरा। | टोळी फेगिनची आहे, आणि आर्टफुल डॉजर त्याचा सर्वांत चलाख खिसेकापू. | கும்பலின் தலைவர் ஃபேகின், அவருடைய திறமையான பிக்பாக்கெட் ஆர்ட்ஃபுல் டாட்ஜர்.
@dickens; A Christmas Carol
One night is enough to change a selfish man. | एक स्वार्थी आदमी को बदलने के लिए एक रात काफ़ी है। | एका स्वार्थी माणसाला बदलायला एक रात्र पुरते. | சுயநலக்காரர் ஒருவரை மாற்ற ஓர் இரவு போதும்.
Three ghosts show him his past, present and future. | तीन भूत उसे बीता कल, आज और आने वाला कल दिखाते हैं। | तीन भुतं त्याला भूत, वर्तमान आणि भविष्य दाखवतात. | மூன்று ஆவிகள் அவருக்கு நேற்று, இன்று, நாளையைக் காட்டுகின்றன.
Scrooge says "Bah! Humbug!" | स्क्रूज कहता है, "बाह! हम्बग!" | स्क्रूज म्हणतो, "बाह! हंबग!" | ஸ்க்ரூஜ் சொல்வது: "பா! ஹம்பக்!"
@austen; Pride and Prejudice
Two people get each other completely wrong at first. | दो लोग शुरू में एक-दूसरे को बिल्कुल गलत समझते हैं। | दोन माणसं सुरुवातीला एकमेकांना अगदी चुकीचं समजतात. | இருவர் முதலில் ஒருவரையொருவர் முற்றிலும் தவறாகப் புரிந்துகொள்கிறார்கள்.
A mother is desperate to find husbands for five daughters. | एक माँ को पाँच बेटियों की शादी की बड़ी चिंता है। | एका आईला पाच मुलींच्या लग्नाची फार घाई आहे. | ஐந்து மகள்களுக்கும் மாப்பிள்ளை தேடித் தவிக்கும் ஓர் அம்மா.
Elizabeth Bennet turns down Mr Darcy. | एलिज़ाबेथ बेनेट मिस्टर डार्सी को मना कर देती है। | एलिझाबेथ बेनेट मिस्टर डार्सीला नकार देते. | எலிசபெத் பென்னட், மிஸ்டர் டார்சியை மறுத்துவிடுகிறாள்.
@h-g-wells; The Time Machine
A dinner guest arrives late, with a story nobody believes. | एक आदमी खाने पर देर से आता है, और उसकी कहानी पर किसी को यकीन नहीं होता। | एक माणूस जेवायला उशिरा येतो, आणि त्याच्या गोष्टीवर कुणाचाच विश्वास बसत नाही. | விருந்துக்குத் தாமதமாக வரும் ஒருவர் சொல்லும் கதையை யாரும் நம்பவில்லை.
He has seen the world more than 800,000 years from now. | वह आठ लाख साल से भी आगे की दुनिया देख आया है। | तो आठ लाख वर्षांहून पुढचं जग पाहून आला आहे. | எட்டு லட்சம் ஆண்டுகளுக்கும் அப்பால் உள்ள உலகைப் பார்த்து வந்திருக்கிறார்.
The gentle Eloi fear the Morlocks who live underground. | सीधे-सादे एलोई ज़मीन के नीचे रहने वाले मॉरलॉक से डरते हैं। | भोळे एलॉय जमिनीखाली राहणाऱ्या मॉरलॉकना घाबरतात. | மென்மையான எலாய்கள், நிலத்தடியில் வாழும் மோர்லாக்குகளைக் கண்டு அஞ்சுகிறார்கள்.
@h-g-wells; The Invisible Man
A stranger takes a room at an inn and never shows his face. | एक अजनबी सराय में कमरा लेता है और कभी अपना चेहरा नहीं दिखाता। | एक अनोळखी माणूस खाणावळीत खोली घेतो आणि कधीच चेहरा दाखवत नाही. | விடுதியில் தங்கும் ஓர் அந்நியர் தன் முகத்தைக் காட்டுவதே இல்லை.
Under the bandages there is nothing to see. | पट्टियों के नीचे देखने को कुछ है ही नहीं। | पट्ट्यांखाली बघण्यासारखं काहीच नसतं. | கட்டுகளுக்குக் கீழே பார்க்க எதுவுமே இல்லை.
Griffin's experiment on himself worked too well. | ग्रिफ़िन का खुद पर किया प्रयोग कुछ ज़्यादा ही सफल रहा। | ग्रिफिनने स्वतःवर केलेला प्रयोग जरा जास्तच यशस्वी झाला. | கிரிஃபின் தன் மீதே செய்த சோதனை அளவுக்கு மீறி வெற்றி பெற்றது.
@verne; Around the World in Eighty Days
It all begins with a bet at a club. | सब कुछ एक क्लब में लगी शर्त से शुरू होता है। | सगळं एका क्लबमध्ये लागलेल्या पैजेपासून सुरू होतं. | எல்லாம் ஒரு கிளப்பில் கட்டிய பந்தயத்தில் தொடங்குகிறது.
Trains, ships and even an elephant in India. | रेलगाड़ियाँ, जहाज़ और भारत में एक हाथी भी। | आगगाड्या, जहाजं आणि भारतात एक हत्तीसुद्धा. | ரயில்கள், கப்பல்கள், இந்தியாவில் ஒரு யானைகூட.
Phileas Fogg and Passepartout race the clock. | फ़िलियस फ़ॉग और पासपार्तू की घड़ी से होड़ है। | फिलियस फॉग आणि पासपार्तूची घड्याळाशी शर्यत. | ஃபிலியஸ் ஃபாக்கும் பாஸ்பார்ட்டூவும் கடிகாரத்தோடு போட்டியிடுகிறார்கள்.
@verne; Twenty Thousand Leagues Under the Seas
They set out to hunt a monster. It was not an animal. | वे एक दैत्य का शिकार करने निकले, पर वह जानवर था ही नहीं। | ते एका राक्षसी प्राण्याच्या शिकारीला निघाले, पण तो प्राणी नव्हताच. | ஓர் அசுரப் பிராணியை வேட்டையாடப் புறப்பட்டார்கள். அது பிராணியே அல்ல.
Three men become guests, and prisoners, on a strange ship. | तीन लोग एक अजीब जहाज़ पर मेहमान भी हैं और कैदी भी। | तीन जण एका विचित्र जहाजावर पाहुणे असतात, आणि कैदीही. | மூவர் ஒரு விசித்திரக் கப்பலில் விருந்தினர்களும் ஆகிறார்கள், கைதிகளும் ஆகிறார்கள்.
Captain Nemo commands the Nautilus. | कैप्टन नीमो नॉटिलस का कप्तान है। | कॅप्टन नेमो नॉटिलसचा कप्तान आहे. | கேப்டன் நெமோ, நாட்டிலஸின் தலைவர்.
@conan-doyle; The Hound of the Baskervilles
An old family legend seems to be coming true. | एक खानदान की पुरानी दंतकथा सच होती लग रही है। | एका घराण्याची जुनी दंतकथा खरी होताना दिसते. | ஒரு குடும்பத்தின் பழைய கதை உண்மையாகிக்கொண்டிருப்பதாகத் தோன்றுகிறது.
Huge footprints are found near a dead man on the moor. | सुनसान दलदली इलाके में एक लाश के पास बड़े-बड़े पंजों के निशान मिलते हैं। | निर्जन माळरानावर एका मृतदेहाजवळ मोठाले पंजांचे ठसे सापडतात. | வெறிச்சோடிய சதுப்பு நிலத்தில், ஒரு சடலத்தின் அருகே பெரிய காலடித் தடங்கள்.
Sherlock Holmes sends Watson to guard Sir Henry. | शर्लक होम्स सर हेनरी की हिफ़ाज़त के लिए वॉटसन को भेजता है। | शेरलॉक होम्स सर हेन्रीच्या रक्षणासाठी वॉटसनला पाठवतो. | சர் ஹென்றியைக் காக்க ஷெர்லாக் ஹோம்ஸ் வாட்சனை அனுப்புகிறார்.
@christie; Murder on the Orient Express
Everyone here is a suspect, and nobody can leave. | यहाँ हर कोई शक के घेरे में है, और कोई जा नहीं सकता। | इथे प्रत्येकावर संशय आहे, आणि कुणीच जाऊ शकत नाही. | இங்கே எல்லோர் மீதும் சந்தேகம், யாரும் வெளியேற முடியாது.
Heavy snow stops the journey, and a passenger is found stabbed. | भारी बर्फ़ से सफ़र रुक जाता है, और एक मुसाफ़िर की लाश मिलती है। | प्रचंड बर्फामुळे प्रवास थांबतो, आणि एका प्रवाशाचा खून झालेला आढळतो. | கடும் பனியால் பயணம் நிற்கிறது, ஒரு பயணி குத்திக் கொல்லப்பட்டிருக்கிறார்.
Hercule Poirot finds twelve wounds and too many clues. | एर्क्यूल पॉयरो को बारह घाव मिलते हैं और सुराग ज़रूरत से ज़्यादा। | हर्क्युल पॉयरोला बारा जखमा सापडतात, आणि पुरावे गरजेपेक्षा जास्त. | ஹெர்குல் பாய்ரோ காண்பது பன்னிரண்டு காயங்கள், தேவைக்கு அதிகமான தடயங்கள்.
@christie; And Then There Were None
Strangers accept an invitation from someone they have never met. | कुछ अजनबी एक ऐसे आदमी का न्योता मान लेते हैं जिससे वे कभी मिले नहीं। | काही अनोळखी लोक कधीच न भेटलेल्या माणसाचं आमंत्रण स्वीकारतात. | முன்பின் சந்திக்காத ஒருவரின் அழைப்பை அந்நியர்கள் சிலர் ஏற்கிறார்கள்.
Ten people on an island die one by one. | एक टापू पर दस लोग एक-एक करके मरते हैं। | एका बेटावर दहा जण एकेक करून मरतात. | ஒரு தீவில் பத்துப் பேர் ஒவ்வொருவராக இறக்கிறார்கள்.
The deaths follow a nursery rhyme, and small figures vanish from the table. | मौतें एक बालगीत के हिसाब से होती हैं, और मेज़ से छोटी मूर्तियाँ गायब होती जाती हैं। | मृत्यू एका बालगीताप्रमाणे होतात, आणि टेबलावरच्या छोट्या मूर्ती नाहीशा होत जातात. | ஒரு குழந்தைப் பாடலின்படியே மரணங்கள் நிகழ்கின்றன, மேசையில் இருந்த சின்னப் பொம்மைகள் மறைகின்றன.
@rowling; Harry Potter and the Philosopher's Stone
A boy learns on his birthday that he is not ordinary at all. | एक लड़के को जन्मदिन पर पता चलता है कि वह मामूली नहीं है। | एका मुलाला वाढदिवशी कळतं की तो साधासुधा नाही. | தன் பிறந்தநாளில், தான் சாதாரணமானவன் அல்ல என்று ஒரு சிறுவனுக்குத் தெரிகிறது.
His first year at school has a three-headed dog and a magic mirror. | स्कूल के पहले साल में तीन सिर वाला कुत्ता और एक जादुई आईना मिलता है। | शाळेच्या पहिल्या वर्षात तीन डोक्यांचा कुत्रा आणि एक जादुई आरसा भेटतो. | பள்ளியின் முதல் ஆண்டிலேயே மூன்று தலை நாய், ஒரு மாயக் கண்ணாடி.
Hagrid brings the letter from Hogwarts. | हैग्रिड हॉगवर्ट्स की चिट्ठी लाता है। | हॅग्रिड हॉगवर्ट्सचं पत्र आणतो. | ஹாக்ரிட் ஹாக்வார்ட்ஸ் கடிதத்தைக் கொண்டுவருகிறார்.
@orwell; 1984
Even your thoughts are not private here. | यहाँ आपकी सोच भी आपकी अपनी नहीं है। | इथे तुमचे विचारही खासगी नाहीत. | இங்கே உங்கள் எண்ணங்கள்கூட உங்களுக்குச் சொந்தமில்லை.
A clerk rewrites old news so the Party is always right. | एक क्लर्क पुरानी खबरें बदलता है, ताकि पार्टी हमेशा सही रहे। | एक कारकून जुन्या बातम्या बदलतो, म्हणजे पार्टी नेहमी बरोबर ठरते. | கட்சி எப்போதும் சரி என்று காட்ட, ஓர் எழுத்தர் பழைய செய்திகளை மாற்றி எழுதுகிறார்.
Big Brother is watching Winston Smith. | बिग ब्रदर की नज़र विंस्टन स्मिथ पर है। | बिग ब्रदरची नजर विन्स्टन स्मिथवर आहे. | பிக் பிரதர், வின்ஸ்டன் ஸ்மித்தைக் கண்காணிக்கிறார்.
@orwell; Animal Farm
A fight for freedom ends with new masters, just like the old ones. | आज़ादी की लड़ाई के बाद नए मालिक आते हैं, बिल्कुल पुराने जैसे। | स्वातंत्र्याच्या लढ्यानंतर नवे मालक येतात, अगदी जुन्यांसारखे. | விடுதலைப் போராட்டத்தின் முடிவில் புதிய எஜமானர்கள், பழையவர்களைப் போலவே.
All are equal, but some are more equal than others. | सब बराबर हैं, पर कुछ बाकी सबसे ज़्यादा बराबर हैं। | सगळे समान आहेत, पण काही जण इतरांपेक्षा जास्त समान आहेत. | எல்லோரும் சமம், ஆனால் சிலர் மற்றவர்களைவிட அதிகச் சமம்.
Napoleon the pig drives Snowball out. | नेपोलियन नाम का सूअर स्नोबॉल को भगा देता है। | नेपोलियन नावाचं डुक्कर स्नोबॉलला हाकलून देतं. | நெப்போலியன் என்ற பன்றி ஸ்னோபாலை விரட்டுகிறது.
@twain; The Adventures of Tom Sawyer
A clever boy makes hard work look like a treat. | एक चालाक लड़का मेहनत के काम को मज़ेदार बना देता है। | एक हुशार मुलगा कष्टाचं काम मजेचं भासवतो. | ஒரு புத்திசாலிச் சிறுவன், கடின வேலையையும் விளையாட்டு போலக் காட்டுகிறான்.
His friends pay him to let them paint a fence. | बाड़ रंगने का मौका पाने के लिए दोस्त उसे चीज़ें देते हैं। | कुंपण रंगवायला मिळावं म्हणून मित्र त्याला वस्तू देतात. | வேலிக்கு வெள்ளையடிக்க, நண்பர்களே அவனுக்குப் பொருள்கள் கொடுக்கிறார்கள்.
Becky Thatcher gets lost with him in a cave. | बेकी थैचर उसके साथ गुफा में खो जाती है। | बेकी थॅचर त्याच्यासोबत गुहेत हरवते. | பெக்கி தாட்சர் அவனோடு ஒரு குகையில் வழி தவறுகிறாள்.
@kipling; The Jungle Book
A child finds a very unusual family. | एक बच्चे को बहुत अनोखा परिवार मिलता है। | एका मुलाला फार वेगळं कुटुंब मिळतं. | ஒரு குழந்தைக்கு மிக விசித்திரமான குடும்பம் கிடைக்கிறது.
Wolves raise him, and a tiger wants him dead. | भेड़िये उसे पालते हैं, और एक बाघ उसकी जान के पीछे है। | लांडगे त्याला वाढवतात, आणि एक वाघ त्याच्या जिवावर उठला आहे. | ஓநாய்கள் அவனை வளர்க்கின்றன, ஒரு புலி அவனைக் கொல்லத் துடிக்கிறது.
Baloo and Bagheera look after Mowgli. | बालू और बघीरा मोगली का ध्यान रखते हैं। | बल्लू आणि बघीरा मोगलीची काळजी घेतात. | பாலுவும் பகீராவும் மோக்லியைப் பார்த்துக்கொள்கிறார்கள்.
@tolkien; The Hobbit
Someone who loves staying at home is pushed into an adventure. | जिसे घर में रहना पसंद है, उसे रोमांचक सफ़र पर जाना पड़ता है। | घरी राहायला आवडणाऱ्याला एका साहसी प्रवासाला जावं लागतं. | வீட்டிலேயே இருக்க விரும்பும் ஒருவர், ஒரு சாகசப் பயணத்துக்குத் தள்ளப்படுகிறார்.
Thirteen dwarves want their gold back from a dragon. | तेरह बौने एक ड्रैगन से अपना सोना वापस चाहते हैं। | तेरा बुटक्यांना ड्रॅगनकडून आपलं सोनं परत हवं आहे. | பதின்மூன்று குள்ளர்களுக்கு ஒரு டிராகனிடமிருந்து தங்கள் தங்கம் வேண்டும்.
Bilbo Baggins finds a ring in Gollum's cave. | बिल्बो बैगिन्स को गॉलम की गुफा में एक अंगूठी मिलती है। | बिल्बो बॅगिन्सला गॉलमच्या गुहेत एक अंगठी सापडते. | பில்போ பேகின்ஸுக்கு கோலமின் குகையில் ஒரு மோதிரம் கிடைக்கிறது.
@dahl; Charlie and the Chocolate Factory
Five lucky children win a visit nobody else can have. | पाँच किस्मत वाले बच्चों को ऐसी सैर मिलती है जो किसी और को नहीं मिलती। | पाच नशीबवान मुलांना अशी सफर मिळते, जी इतर कुणालाच मिळत नाही. | அதிர்ஷ்டசாலிக் குழந்தைகள் ஐவருக்கு, வேறு யாருக்கும் கிடைக்காத ஒரு வாய்ப்பு.
A golden ticket is hidden under a sweet wrapper. | एक सुनहरा टिकट मिठाई के रैपर के अंदर छिपा है। | एका गोड खाऊच्या वेष्टनात सोनेरी तिकीट लपलेलं आहे. | இனிப்பின் உறைக்குள் ஒரு தங்கச் சீட்டு ஒளிந்திருக்கிறது.
Willy Wonka and the Oompa-Loompas run the place. | यह जगह विली वोंका और ऊम्पा-लूम्पा चलाते हैं। | ही जागा विली वोंका आणि उम्पा-लुम्पा चालवतात. | இந்த இடத்தை நடத்துவது வில்லி வோங்காவும் ஊம்பா-லூம்பாக்களும்.
@dahl; Matilda
A brilliant child has parents who do not care. | एक बहुत होशियार बच्ची, जिसके माता-पिता को कोई परवाह नहीं। | एक अतिशय हुशार मुलगी, जिच्या आईवडिलांना काहीच पडलेली नाही. | மிகவும் புத்திசாலியான ஒரு சிறுமி, அக்கறையே இல்லாத பெற்றோர்.
She reads a whole library, then moves things with her eyes. | वह पूरी लाइब्रेरी पढ़ डालती है, फिर आँखों से चीज़ें हिलाने लगती है। | ती सगळं वाचनालय वाचून काढते, मग नजरेने वस्तू हलवू लागते. | நூலகத்தையே படித்து முடித்த அவள், கண்களாலேயே பொருள்களை நகர்த்துகிறாள்.
Miss Honey is kind. Miss Trunchbull is not. | मिस हनी दयालु हैं, मिस ट्रंचबुल बिल्कुल नहीं। | मिस हनी प्रेमळ आहेत, मिस ट्रंचबुल अजिबात नाहीत. | மிஸ் ஹனி அன்பானவர். மிஸ் ட்ரஞ்ச்புல் அப்படி இல்லை.
$clues$, chr(10)) loop
    continue when btrim(line) = '';
    if line like '@%' then
      parts := regexp_split_to_array(btrim(substr(line, 2)), '\s*;\s*');
      select id into strict book from private.scribble_titles
        where author = parts[1] and title = parts[2];
      clues := '[]';
    else
      parts := regexp_split_to_array(btrim(line), '\s*\|\s*');
      clues := clues || jsonb_build_array(jsonb_build_object(
        'en', parts[1], 'hi', parts[2], 'mr', parts[3], 'ta', parts[4]));
      if jsonb_array_length(clues) = 3 then
        insert into private.guess_books values (book, clues);
      end if;
    end if;
  end loop;
end;
$load$;

commit;
