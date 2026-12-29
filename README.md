# BookedIn

**Good books are better with company.** Read free classics, mark the exact line that moved you, talk to the characters, and find out with friends who remembers the most. In English and nine Indian languages, by voice or by typing.

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), Dec 25–30, 2026. Track: Read More Books.

![Two open pages of The Jungle Book in the BookedIn reader](docs/img/read-wide.webp)

## Try it live

**[bookedin-reads.vercel.app](https://bookedin-reads.vercel.app)**

1. **Sign up and use it freely.** It takes a username, an email and a password. You can also choose **Continue as guest**.
2. **Want to see it already full?** These two accounts have demo data: books, reading days, comments, reviews and Battle games. They are friends with each other, so log in to both, in two browsers, to try the things friends do together.

   | Email | Password |
   |---|---|
   | `joshipratham448@gmail.com` | `password` |
   | `lokeshdhariyal@gmail.com` | `lokesh123` |

   Everyone shares these two, so please leave their settings as they are, and use your own account for anything you want to keep.

## The problem

People start books, don't finish them, and forget what they read. Reading is also lonely, and most reading apps expect you to be comfortable in English.

BookedIn gives you a reason to come back to the book: a friend waiting for your chapter, a character to question, a game to win.

## What you can do

**Read**
- Choose from 44 free classics, or make an account and add your own PDF, ODT or TXT file, for you and up to five friends.
- Turn pages that bend like paper. Highlight a line, comment on it, or leave a voice note there. A small sign in the margin shows where others did, and you can hear their voice notes in your own language.
- Listen to the book in a voice that suits it: a mystery does not sound like a comedy.
- Get a summary of any chapter, in your language, to read or to hear.
- Leave a ribbon in a page, woven in the colours of that book.

**Talk to the book**
- Ask the book, or someone from its pages, anything you like. Talk live or type.
- They are told not to spoil what comes after your page.

![Talking to The Adventures of Sherlock Holmes](docs/img/talk-wide.webp)

**Read with a friend**
- In a **reading relay**, you explain a chapter in your own words, beside the open book. Your friend takes a quiz on it, and then the next chapter opens.
- When you finish a book, say how it should have ended. AI writes your ending, and you can keep it.
- Read a book we don't have? Find it in the Library search, review it, and write your own ending for it too. Reviews are translated into your language, and you can listen to them.

**Play in the Battle rooms,** with friends or alone

| Game | How it works |
|---|---|
| Book Hunt | An author's name appears. Find their books before the time runs out. |
| Topic Battle | Silly prompts, 20 seconds to talk. Friends vote, and the AI scores and jokes. |
| Sneaky Story | Build one story together, and hide a secret word in it. |
| Guess the Book | One mystery book and a small clue. More clues cost points. |
| Book with Friends | Read a book together, then find out who really read it. |

**Make it yours**
- A few quick questions turn you into a book, with a title and a cover you design.
- Each day you read weaves a row of your monthly bookmark, in the colours of that day's book.

The whole app is in English, Hindi, Marathi, Tamil, Bengali, Telugu, Gujarati, Kannada, Malayalam and Punjabi.

## How we use Sarvam AI

| Sarvam model | What it does in BookedIn |
|---|---|
| **Saaras v4** (speech to text) | Writes out voice notes, relay explanations, Battle answers and what you say to a book |
| **Bulbul v4 Flash** (text to speech) | Reads pages, summaries, reviews and translated voice notes aloud, and gives the books and characters their voices |
| **Sarvam-105B** (chat) | Writes chapter summaries, quizzes and your endings, translates lines, voice notes, reviews and summaries, marks relay explanations, and judges Battle games |
| **Sarvam-105B Conversations** (chat) | Answers as the book or its characters |
| **Mayura** (translation) | Translates pages for listening in another language, and steps in for lines and comments when the large model does not answer |
| **Sarvam-Translate** (translation) | Puts relay quizzes and key points into your language |
| **Document AI** | Reads the pages of a scanned PDF that someone adds |

Reading aloud is more than text to speech. The voice, speed and expression follow the book's genre, and the text is translated first if you want to listen in another language. See [voices.ts](components/reading/voices.ts).

## Built with

- [Next.js](https://nextjs.org) 16, React 19 and Tailwind CSS 4, on Vercel
- [Supabase](https://supabase.com) for accounts, data, audio and live rooms, with row level security on every public table
- Sarvam AI, called only from the server, so the key never reaches the browser

## Run it yourself

1. Get the code and install it:

   ```bash
   git clone https://github.com/salimshaddy18/sarvam_YEHackathon.git
   cd sarvam_YEHackathon
   npm install
   ```

2. Copy the settings file, then fill in the values you have:

   ```bash
   cp .env.example .env.local
   ```

   | Value | Needed for |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Accounts, and everything people save or play together |
   | `SARVAM_API_KEY` | Voices, translation, talking to books and all AI answers. Get one from [indus.sarvam.ai](https://indus.sarvam.ai) |
   | `TRANSLATION_SAVE_KEY` | Optional. Saves translations and summaries so they are made only once |
   | `BATTLE_JUDGE_KEY` | Saves the AI's scores in Battle |

3. Start the app, then open http://localhost:3000:

   ```bash
   npm run dev
   ```

Without Supabase you can still look around: choose **Log in** and use `test@test.com` with the password `password`. This test account works only on your own computer, never on the live site.

Before you push, run `npm run lint` and `npm run build`.

## Working on the code

| Folder | What is in it |
|---|---|
| `app/` | Pages and server routes |
| `components/` | The screens' parts: `reading/`, `battle/`, `library/`, `profile/` and shared ones in `ui/` |
| `lib/` | Books, languages, sessions, and the shared Sarvam code in `lib/sarvam/` |
| `content/books/` | The full text of every book |
| `supabase/migrations/` | Every change to the database |

- Read [DESIGN.md](DESIGN.md) before building a screen. Claude Code picks up the project rules from [CLAUDE.md](CLAUDE.md) by itself.
- [ROADMAP.md](ROADMAP.md) has our original plan, and who owns which folders and tables.
- The database is shared. Ask the team before running a file from `supabase/migrations/`.
- `npm run visitors` shows how many people visited, and `npm run visitors 30` covers the last 30 days. It needs `TRANSLATION_SAVE_KEY`.
- Never put API keys in this repo. It is public. Keep them in `.env.local`, which Git ignores.

## Team

| Person | Part |
|---|---|
| Lokesh | Battle |
| Pratham | Setup, accounts, Library and book pages |
| Tushar | Reading Space, Profile, friends and author pages |

## Books and pictures

Every book is out of copyright, and its text comes from [Project Gutenberg](https://www.gutenberg.org). The original EPUB files are in `public/downloads/`. Keep their licence page if you share them.

`python3 scripts/build_texts.py` turns those files into the texts in `content/books/` and counts the pages and words. Read them with `getBookText` and `getPage` from [lib/books/text.ts](lib/books/text.ts). Comments and highlights should be saved with the paragraph number.

The covers are scans of real early editions, from Project Gutenberg, Wikimedia Commons and the Internet Archive. Some first editions had blank covers, so those show their title page. The paintings inside the covers are public domain or CC0, from Wikimedia Commons. Each book in [lib/books/data.ts](lib/books/data.ts) links to its sources.
