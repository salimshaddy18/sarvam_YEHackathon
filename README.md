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

## Status

The landing page is built. Registration and guest access are not connected yet.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. To log in, use the test account: username `test` or email `test@test.com`, password `password`. It works only on your own computer, never on the live site.
