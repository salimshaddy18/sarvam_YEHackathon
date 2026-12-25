# BookedIn: rules for every Claude on this project

- Read [ROADMAP.md](ROADMAP.md) for the plan. Edit only the folders and tables owned by the person you are working with.
- Before building or changing any screen, read [DESIGN.md](DESIGN.md) and follow it. Run through its checklist before you say a screen is done.
- Use the shared colours, timings and `components/ui/` parts. Do not add new colours, fonts or animation styles without asking.
- The whole app is multilingual: English, Hindi, Marathi and Tamil. Never write text straight into a component.
  - Add the English message to `lib/i18n/messages/en.ts` first, then translate it in `hi.ts`, `mr.ts` and `ta.ts`. The type check fails if a language is missing one.
  - Read messages with `await getMessages()` in server components and `useI18n()` in client components. Fill in values with `fill("Page {page}", { page })`.
  - This covers everything people see or hear: buttons, errors, empty states, labels for screen readers, and page titles. Server actions return the message's name, not its text.
  - Format numbers and times with `Intl` and the current language. Leave room for longer words, and check each screen in Tamil at 375 px wide.
  - Never translate word for word. Ask what a native speaker would say on that button or screen, and write that, even if the words are different. "I am a: reader / author" becomes "आप कौन हैं?" (who are you?), not "मैं हूँ". Prefer everyday words, such as "लाइब्रेरी" over "पुस्तकालय". Read each line on the real screen, next to what surrounds it.
- Never put API keys in the repo. It is public.
