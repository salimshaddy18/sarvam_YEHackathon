# BookedIn: QA before we submit

Tested on 29 December 2026. Everything we found in the code is fixed and tested again, except the few points under "Left as it is".

**The hackathon closes tonight at midnight (12 AM, 30 December).**

## Still to do, outside the code

| # | What | Who |
| --- | --- | --- |
| 1 | Put the latest `main` on the live site. It is still the old version: `/forgot` gives a 404 there | Pratham |
| 2 | After that, run `supabase/migrations/20270104100000_private_cards.sql` in Supabase | Lokesh |
| 3 | Add a public link to the demo video to the README | Everyone |
| 4 | Give the GitHub repo a description and a link to the live site | Owner of the repo |
| 5 | Set up the email sender and the redirect links in Supabase. Until then, forgot-password emails may not arrive | Pratham |
| 6 | Do the [last check](#last-check-on-the-live-site), then submit on Discord | Everyone |

---

## Fixed

### Battle
| Problem | Now |
| --- | --- |
| "Leave room" could not be pressed during a game | Works in all five games. Four were checked on phone, tablet and laptop, and Book with Friends on a phone. It asks before you leave. |
| "Invite friends" showed when playing alone | Gone |
| "Start game" was under the bottom menu on phones | Above it in four games. In Book Hunt it comes after the choices, so people choose first and then start. |
| Big empty lower half on tablets | Bigger characters, and everything sits nearer the middle |
| A room that does not exist looked like an invite | You still press "Join room" first. Then it says there is no such room, and a button takes you to Battle. |
| Sneaky Story said "Talk now!" when you type | It has its own words for typing |
| Relay news covered the top of a game | It stays away inside a room |

### Library, book pages and first page
| Problem | Now |
| --- | --- |
| Characters did not come in some books | 12 books, Dracula and Peter Pan included, have a fixed list that comes at once. For the other books, we ask the AI a second time when its answer breaks off. |
| Guests had to scroll past the whole form | "Continue as guest" is at the top, on the first phone screen in all ten languages |
| Nothing told a new visitor what to try | "New here? Try these first" in the Library: talk to Sherlock Holmes, hear a book in your language, play a game. It goes away after two books are started. |
| "Talk to me!" was easy to miss | Right under "Start reading" |
| Six languages showed book titles in English | All 44 books have a title, author and description in Bengali, Telugu, Gujarati, Kannada, Malayalam and Punjabi |
| Shared book links did not name the book | The first page says "Come in to open “Dracula”" |
| No picture when a link is shared | Added |
| Library was slow on weak phones | It downloads 99 KB of fonts in English, down from 814 KB |

### Reader, relay and Profile
| Problem | Now |
| --- | --- |
| Page numbers did not match | Outside the reader we show how much is read, such as "12% read" |
| Listen language and Chapter summary were behind "More" on phones | Both are in the bar at the bottom |
| Relay was hard to try alone | "Try it with a sample" writes an explanation for you, when you practise alone |
| Translating part of a sentence went wrong | Sarvam-105B translates lines now, and Mayura steps in if it does not answer |
| `/read/ending/<book>` worked for a book you never finished | It takes you to the book |

### Small things
- No sideways movement on 320 px phones.
- The bottom menu is lower on a phone held sideways.
- The name on the profile book is at least 14 px, and the review links in the Shelf tab are 44 px tall.
- The 404 page, old friend links and the profile tabs have a main heading for screen readers.
- "Do this later" looks like a button now.
- The product page names all five games.
- Opening a finished Sneaky Story again no longer gives an error.

## Left as it is
- **"Story so far" when you come back to a book.** This is a new feature, not a fix. Chapter summary is one tap away for now.
- **Speaking Hindi while "Talk in" is English.** The character answers in the language you picked.
- **The book cover button.** One screen reader check still complains that its label does not match the words printed inside the cover.

## Please have a native speaker look
The new titles and descriptions in six languages were written with Sarvam. I translated them back into English to check the meaning, and corrected about 30 by hand. A few may still sound a little stiff.

---

## What works well

**Screens**
- 24 screens with an account on phone, tablet and laptop, the same screens as a guest on phone and laptop, and 5 logged-out screens. No broken pictures, sideways scrolling or page errors at these sizes.
- Dark mode on a phone.
- All ten languages at 375 px on 10 main screens. Nothing is broken. Only long book titles get shortened.

**Account**
- Sign up, log in, wrong password, taken username, change username, change password, delete account.
- A guest can turn into a real account.
- The 7 questions, and "Do this later".

**Reading**
- Page turning, contents, bookmark, private note, like, review and finishing a book.
- Adding your own book from a text file, and publishing a book as an author.
- Pages keep turning when the internet drops.
- Search finds a book even with a spelling mistake.

**With a friend**
- Friend request, accept, share a book, and a relay between two people.
- Room invite, joining from the notification, and starting a game together.
- A stranger cannot open someone else's relay.

**Real Sarvam AI**

| Feature | Result |
| --- | --- |
| Talk to Sherlock Holmes | Characters came in 2.3 s. He stayed in character and refused to spoil the ending. |
| Live voice talk | Heard the question and answered aloud |
| Listen, in English and Hindi | First sound file ready in 3.7 s and 4.6 s |
| Chapter summary | 1.4 s |
| Translate a line | 1.4 s |
| Write a new ending | 2.4 s |
| Relay marking | 2.6 to 4.8 s |
| Topic Battle, by voice | Heard the answers and gave points |
| Sneaky Story, by typing | Finished, with a title, points and a funny review |

---

## Not tested
Please try these on real devices if you can:
- A real iPhone and a real Android phone. I used phone-sized browser windows.
- Two people in one room **on the live site**. My test copy does not have Supabase's live updates.
- Emails, such as forgot password. These need the email sender to be set up.
- Adding a PDF, mainly a scanned one.
- Recording a voice note on a line.
- Guess the Book by voice, and a full Book with Friends game, with the real AI. Both games were finished earlier today with a pretend AI.
- Every single button on the busiest screens (a book page, Battle, a reader's profile, Add a book). I pressed most of them, but the automatic click test ran out of time there.

## Last check on the live site
Do this once on a phone and once on a laptop, after the last deploy:

- [ ] `/forgot` opens and does not give a 404
- [ ] Continue as guest, and the Library opens
- [ ] Open Sherlock Holmes, press "Talk to me!" and ask him something
- [ ] Open Dracula and Peter Pan, and check that characters come
- [ ] Open a book and listen in Hindi
- [ ] Play one game alone, and leave in the middle of it
- [ ] Play one game with a teammate
- [ ] Change the language to Tamil and look around
- [ ] The README, demo video and product page links all open
- [ ] The project is submitted on Discord **before midnight**
