# BookedIn

A social reading app: find a book, read it, comment on the exact line, and play book games with friends.

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), Dec 25–30, 2026. Track: Read More Books.

## The problem

People start books, don't finish them, and forget what they read.

## What's in the app

- **Library:** browse books from every genre and read other people's reviews.
- **Your own books:** add a PDF, ODT or TXT. We find its chapters and its author. Only you, and up to five friends you pick, can see it.
- **Reading Space:** read, highlight, comment on a line, and add notes or voice notes.
- **Battle:** play book games with friends, scored by AI.
- **Profile:** you as a book, with a title made from your answers and a cover you design, your books, favourite authors, reviews, games and friends.

See [ROADMAP.md](ROADMAP.md) for the full plan and who is building what.

## Planned stack

- Next.js on Vercel
- Supabase for login, data and audio
- Sarvam AI for speech to text, game questions and scoring, translation and voices

## Get started

1. Get the code and install it:

   ```bash
   git clone https://github.com/salimshaddy18/sarvam_YEHackathon.git
   cd sarvam_YEHackathon
   npm install
   ```

2. Create your own branch. Use the name for your part:

   | Person | Part | Branch |
   |---|---|---|
   | 1: Lokesh | Battle | `person-1-battle` |
   | 2 | Setup, landing, login, Library | `person-2-library` |
   | 3: Tushar | Reading Space, Profile | `tushar-reading` |

   ```bash
   git switch -c person-1-battle
   git push -u origin HEAD
   ```

3. Connect the database. Copy `.env.example` to `.env.local` and fill in the two values. Ask a teammate for them privately. Without them the app still runs, but only the test account can log in.

4. Start the app, then open http://localhost:3000:

   ```bash
   npm run dev
   ```

5. Create an account, or choose **Log in** and use the test account: email `test@test.com`, password `password`. The test account is not in the database. It works only on your own computer, never on the live site.

To see how many people visited, run `npm run visitors`, or `npm run visitors 30` for the last 30 days. It needs `TRANSLATION_SAVE_KEY` in `.env.local`.

Before building a screen, read [DESIGN.md](DESIGN.md). If you use Claude Code, it picks up the project rules from [CLAUDE.md](CLAUDE.md) by itself.

Never put API keys in this repo. It is public. Keep them in `.env.local`, which Git ignores.

## Status

**Done**
- Project setup and shared theme
- Landing page
- Accounts, guest access and log in with Supabase
- Your place in each book, saved to your account
- Library with 44 free books, genres and search
- Book pages with an opening-cover animation and a download button
- The full text of every book, split into chapters, pages and numbered paragraphs
- A full-screen reader: turn pages by tapping, swiping or with the arrow keys, jump between chapters, change the text size, and read on old paper, a plain page or at night. It remembers your place in every book.
- Reading tab with the books you have open
- Dock with the 4 tabs, and smooth changes between pages
- English, Hindi, Marathi and Tamil throughout

**Still missing from the shared setup**
- Tables for comments, reviews, friends and game rooms. Each owner adds their own in `supabase/migrations/`.
- Highlights, comments and voice notes in the reader
- The Profile, which turns each reader into a book from seven quick questions. Favourite genres come first in the Library
- Battle, which is a placeholder for now

## Books and pictures

Every book is out of copyright, and its text comes from [Project Gutenberg](https://www.gutenberg.org). The original EPUB files are in `public/downloads/`. Keep their licence page if you share them.

`python3 scripts/build_texts.py` turns those files into the texts in `content/books/` and counts the pages and words. Read them with `getBookText` and `getPage` from [lib/books/text.ts](lib/books/text.ts). Comments and highlights should be saved with the paragraph number.

The covers are scans of real early editions, from Project Gutenberg, Wikimedia Commons and the Internet Archive. Some first editions had blank covers, so those show their title page. The paintings inside the covers are public domain or CC0, from Wikimedia Commons. Each book in [lib/books/data.ts](lib/books/data.ts) links to its sources.
