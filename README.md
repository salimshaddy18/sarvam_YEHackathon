# BookedIn

A social reading app: find a book, read it, comment on the exact line, and play book games with friends.

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), Dec 25–30, 2026. Track: Read More Books.

## The problem

People start books, don't finish them, and forget what they read.

## What's in the app

- **Library:** browse books from every genre and read other people's reviews.
- **Reading Space:** read, highlight, comment on a line, and add notes or voice notes.
- **Battle:** play book games with friends, scored by AI.
- **Profile:** your books, favourite authors, reviews, games and friends.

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

3. Start the app, then open http://localhost:3000:

   ```bash
   npm run dev
   ```

4. Choose **Log in** and use the test account: username `test` or email `test@test.com`, password `password`. It works only on your own computer, never on the live site.

Before building a screen, read [DESIGN.md](DESIGN.md). If you use Claude Code, it picks up the project rules from [CLAUDE.md](CLAUDE.md) by itself.

Never put API keys in this repo. It is public. Keep them in `.env.local`, which Git ignores.

## Status

**Done**
- Project setup and shared theme
- Landing page
- Log in and log out with the test account

**Still missing from the shared setup**
- Supabase, which is needed for real accounts, guest access, saved comments and game rooms
- Navigation for the 4 tabs: Profile, Library, Reading Space and Battle
