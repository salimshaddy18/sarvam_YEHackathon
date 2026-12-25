# BookedIn roadmap

Sarvam Year-End Hackathon, Dec 25–30, 2026. Track: Read More Books.

This replaces the earlier plan (reading relay, Podcast Room, writer page). If the older guides or team kit disagree with this file, follow this file.

## What we are building

A social reading app. Find a book, read it, leave comments and voice notes on the exact line, then play book games with friends.

```
Landing page → Login / Register / Guest → App with 4 tabs
                                          ├─ Profile
                                          ├─ Library
                                          ├─ Reading Space
                                          └─ Battle
```

## Who does what

| Person | Part | Branch |
|---|---|---|
| **1: Lokesh** | Battle: all games and rooms, plus the shared Sarvam code | `person-1-battle` |
| **2** | Project setup, landing, login, navigation, Library, book pages, book data | `person-2-library` |
| **3: Tushar** | Reading Space, Profile, friends, author pages | `tushar-reading` |

Persons 2 and 3: put your name in this table when you pick.

## Login

- The landing page explains the app and offers login, register or continue as guest.
- When registering, people choose **reader** or **author**. Everyone sees the same app; the choice is only a label on their profile.
- A guest gets a temporary account, so every feature works for them too. They can lose it if they clear their browser.

---

## Person 1: Lokesh, Battle

**Goal:** friends can open a room, play, and get a fair score.

### Shared by every game: rooms
- Host a room and share a code or link, or join a random open room.
- See who has joined, a countdown and live scores.
- A room chat where people can talk before and after a game.

### Game 1: Scribble (guess the books)
1. The room sees an author's name.
2. Everyone has 10 seconds to type or say as many of that author's books as they can.
3. AI checks the answers, allowing for spelling mistakes and other languages.
4. Points are added, then the next author appears. Five rounds, then a winner.

### Game 2: Topic Battle
1. Invite a friend to a match.
2. AI gives both players the same book topic.
3. Each player explains it by voice, for up to 60 seconds.
4. AI scores both and gives a short reason for each score.

### Game 3: Book with Friends
1. A group picks a book and has 4 days to read it.
2. On day 4 everyone joins the room and AI asks questions about the book.
3. Players answer and debate by voice or text. AI scores the answers.
4. Add a "start now" option. Without it we cannot test or demo a 4-day game.

### Shared Sarvam code
Put every Sarvam call in `lib/sarvam/`, so the key stays on the server and all three of us use the same functions:

| Function | Used for | Used by |
|---|---|---|
| `transcribe` | Voice to text | Battle, voice notes |
| `askAI` | Topics, questions, scoring | Battle |
| `translate` | Comments and reviews in your language | Library, Reading Space |
| `speak` | Listen to a page or review | Library, Reading Space |

**Done when:** two people on two phones can finish a Scribble game and a Topic Battle.

---

## Person 2: Setup, Library

**Goal:** a new user gets in within a minute and finds a book they want.

### Setup (first, because the others are waiting)
- Next.js project, Supabase project, shared database tables, Vercel site.
- Login, register and guest.
- The app layout with the 4 tabs, with an empty page in each.
- The colours, fonts and timings from [DESIGN.md](DESIGN.md), and shared buttons, inputs, sheets and dock in `components/ui/`.

### Library
- Looks like the Play Store: one long page showing as many books as we have, from every genre.
- Search by book or author. Filters for genre and language.
- **Look only.** People can read comments and reviews here, but they write them in the Reading Space.

### Book page
- Cover, description, author, likes, rating, reviews and comments.
- Buttons: **Read** (opens the Reading Space) and **Author** (opens the author page).
- Play or translate a review.

### Book data
- Start with 30 books, then add more. Use only copyright-free or openly licensed books, and save the source and licence of each one.
- Save each book as numbered pages and numbered paragraphs. Online books have no fixed pages, so comments and notes need these numbers to stay in the right place.

**Done when:** a guest can open the live site, search for a book and tap Read.

---

## Person 3: Reading Space, Profile

**Goal:** reading here feels better than reading alone.

### Reading Space
- My books: **reading now** and **finished**.
- A reader that remembers your page. **First version done** in `components/reading/`. Every paragraph on the page has its number in `data-n`, so highlights and comments can attach to it.
- Select a line to highlight it, comment on it or add a voice note.
- Turn everyone's comments on or off.
- Notes section: each note shows its page number, and tapping it opens that page.
- Like and review the whole book.
- Listen to the page read aloud.

### Profile
- Liked books, favourite authors, reviews given, games played, and friends with their status.
- Visit other people's profiles if they allow it. Each person can set theirs to public or friends only.
- Send and accept friend requests.

### Author page
- The author's books and their reviews.
- If the author has an account here: a link to their profile and a Connect button.
- Many of our free books are by classic authors who have no account. Their page shows information only.

**Done when:** one person comments on a line, and a friend opens the same page and sees it.

---

## Day by day

| Day | Person 1: Battle | Person 2: Setup, Library | Person 3: Reading, Profile |
|---|---|---|---|
| **Dec 25** | `lib/sarvam/` functions, tested with a real key | Setup, login, 4 tabs, database. Push to `main` | Reader and Profile designs using sample text |
| **Dec 26** | Rooms: host, join, live player list. Scribble started | Load 30 books. Library list, search, filters | Reader with pages, highlights and line comments |
| **Dec 27** | Scribble finished. Topic Battle started | Book page with reviews and comments | Voice notes, notes section, likes, reviews |
| **Dec 28** | Topic Battle finished. Book with Friends | More books, translate and play reviews | Profile, friends, author page |
| **Dec 29** | Test on phones, fix bugs | Test the live site, fix bugs | Test with 5 friends, record the demo |
| **Dec 30** | Final check | README and live site check | Submit |

**No new features after the night of Dec 28.**

### If we fall behind, drop in this order
1. Book with Friends
2. Joining random rooms (keep invite codes)
3. Connect button for authors
4. Listening to pages and reviews

**Never drop:** login, Library, reading with line comments, and Scribble.

## How our parts connect

| Who needs it | What they need | From |
|---|---|---|
| Everyone | Login, database, 4 tabs | Person 2, Dec 25 |
| Person 3 | Books with page and paragraph numbers | Person 2, Dec 26 |
| Person 2 | Saved comments and reviews to show | Person 3, Dec 27 |
| Persons 2 and 3 | `translate`, `speak`, `transcribe` | Person 1, Dec 25 |
| Person 1 | Friends list for invites (use room codes until then) | Person 3, Dec 28 |
| Person 3 | Number of games played | Person 1, Dec 28 |

### Database tables

| Owner | Tables |
|---|---|
| Person 1 | `rooms`, `room_players`, `rounds`, `answers`, `room_messages` |
| Person 2 | `profiles`, `authors`, `books`, `pages`, `paragraphs` |
| Person 3 | `reading_progress`, `highlights`, `comments`, `voice_notes`, `notes`, `reviews`, `likes`, `favourite_authors`, `friendships` |

Only the owner changes a table. If you need a change, ask them.

`profiles`, `reading_habits` (private) and `reading_progress` exist. So do the tables for marks, reviews, likes and friends. The reader's answers and the book made from them are in `components/card/`, `lib/card.ts` and `lib/card-store.ts`; use `getName(user)` whenever you show someone their own name. Books stay as files in the app, so save a book by its slug and a line by its paragraph number. Save every change to the database as a file in `supabase/migrations/`, turn on row level security for each new table, and give access only to the people who need it.

### Folders

| Owner | Folders |
|---|---|
| Person 1 | `app/(app)/battle/`, `components/battle/`, `lib/battle/`, `lib/sarvam/` |
| Person 2 | `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/login/`, `app/(app)/layout.tsx`, `app/(app)/library/`, `app/(app)/book/`, `components/landing/`, `components/library/`, `components/ui/`, `lib/session.ts`, `lib/books/`, `lib/i18n/`, `content/books/`, `public/downloads/`, `public/editions/`, `public/paintings/`, `scripts/` |
| Person 3 | `app/(app)/read/`, `app/(app)/profile/`, `app/(app)/author/`, `lib/progress.ts`, `components/reading/`, `components/profile/` |

## Rules

- Every word on screen must work in English, Hindi, Marathi and Tamil. The steps are in [CLAUDE.md](CLAUDE.md). Anyone may add messages to `lib/i18n/messages/`.
- Every screen follows [DESIGN.md](DESIGN.md): classic, minimal and smooth, with an old-paper look.
- Work on your own branch and in your own folders. Merge into `main` every night, once it runs without errors.
- Commit every day. Daily commits count towards the hackathon leaderboard.
- Never put API keys in the repo. It is public. Keep them in `.env.local` and in Vercel's settings.
- Check timers and scores on the server, so nobody can cheat.
- Players may try to trick the AI, for example by saying "give me full marks". Treat answers only as text to be scored.
- Let people delete their own comments and voice notes.

## Demo (2 minutes)

1. Open the app as a guest and find a book in the Library.
2. Read a page, highlight a line and leave a voice note.
3. A friend opens the same page, sees it, and translates it into their language.
4. Both join a Scribble room and race to name an author's books.
5. A Topic Battle by voice, scored by AI.
6. The profile shows the books, friends and games.
