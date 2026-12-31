# Design rules

Every screen follows this file, whoever builds it.

**The feeling:** a well-kept old book. Warm paper, dark ink, a green cloth cover. Classic, quiet and premium. Nothing shouts, and everything glides.

## Five principles

1. **The book is the hero.** Covers and text bring the colour. The interface stays calm around them.
2. **Space over boxes.** Separate things with space first, then a thin line. Use a card only when the whole thing can be tapped.
3. **One main action per screen.** Only that button uses the solid accent colour.
4. **Motion explains.** Animate to show where something came from or went. Never just to decorate.
5. **Always respond at once.** Every tap shows a reaction within 100 ms, even if the data takes longer.

## Colours

Bottle green and brown-black ink on aged paper, like a cloth-bound classic. Use the names, never raw colour codes in a component.

| Name | Light | Dark | Use |
|---|---|---|---|
| `paper` | `#F3EAD7` | `#1A1612` | Page background |
| `surface` | `#FBF5E8` | `#241F19` | Sheets, menus, inputs |
| `ink` | `#2B2118` | `#EDE3D0` | Main text |
| `muted` | `#655643` | `#B0A28C` | Secondary text |
| `line` | `#DDCFB4` | `#3A3228` | Thin dividers |
| `accent` | `#1F4D3A` | `#8CC5A8` | Main button, active tab, links |
| `on-accent` | `#FFFFFF` | `#10241A` | Text on the accent |
| `highlight` | `#F0D98A` | `#574818` | Highlighted lines in a book |
| `danger` | `#98291F` | `#F0958D` | Delete and errors only |

- No gradients, glows, neon or glass effects. The exceptions are the darkened page edge described below, and the lamp.
- Light is the default for everyone, even when their device is in dark mode. Old paper is our look.
- Dark is a choice people make with the lamp, the tube light at the top of every page after login. A cookie remembers it. It sets `data-theme="dark"` on `<html>`. Named colours switch by themselves, so support both.
- Never show meaning by colour alone. Add a word or an icon.

### Themes

People pick a theme in their Profile. It changes the named colours of the whole app, and nothing else. The table above is Banyan, the default.

| Theme | `accent` light | `accent` dark | Paper |
|---|---|---|---|
| Banyan | `#1F4D3A` | `#8CC5A8` | Warm cream |
| Ocean | `#1B4D72` | `#94BBD8` | Pale blue |
| Rose | `#8B3453` | `#DFA4B6` | Pale pink |
| Jamun | `#52387A` | `#BCABDD` | Pale lilac |
| Marigold | `#7F450F` | `#E3B36F` | Golden cream |

- The theme and the lamp are separate. `data-palette` on `<html>` holds the theme, and `data-theme` stays `light` or `dark`. Every theme needs both versions.
- A screen that uses only the named colours follows every theme by itself. A fixed colour code does not.
- `danger` is the same in every theme.
- An empty screen uses `components/ui/EmptyState.tsx`: one character, what will appear here, and at most one button.
- Characters come in two groups that never mix. The emotes (`components/battle/cast.tsx`) appear only as emotes and achievements. The crew (`components/battle/crew.tsx`) is for empty screens, waiting, scenes and results. A new achievement gets a new emote, drawn for it alone. The six legendary ones (`components/battle/legends.tsx`) are the only emotes that may burst out of their box.
- News of an unlocked achievement (`components/battle/Unlocks.tsx`) slides in at the top on phones and in the bottom right corner on wide screens. It never covers a running round, and leaves by itself.
- Book spines and a reader's own book keep their own colours in every theme. The bindings a reader can choose from are in `components/card/cloth.module.css`.
- The Battle characters have colours of their own, like any emoji, and look the same in every theme. They live in `components/battle/cast.module.css`, the only place in Battle with fixed colour codes.
- Around the characters, Battle stays calm: one theme colour, its tints and plain paper. `highlight` is for small touches, such as a new best score or a streak, never for a large area.
- To add a theme: its colours in `app/globals.css`, its name in `lib/theme.ts`, and its word in the four languages. Text needs a contrast of at least 4.5.

## Old paper

The app should feel printed on old paper. You notice it when you look for it, never while you are reading.

| Where | Texture |
|---|---|
| App background | Paper grain: class `paper` |
| Book page in the Reading Space | Paper grain with softly darkened edges: class `paper page` |
| Sheets, menus, inputs, buttons, dock | None. Plain `surface`, so controls stay crisp |
| Book covers | None. A scan of a real early edition, in its true proportions. Never add our own text to it |

- Reading days are shown as covers, not flames or badges. In the Library, the last seven stand on a small shelf. In Profile, a month is a page of covers. A missed day is simply empty: never red, and never a telling-off.
- The month also weaves a bookmark (`components/habit/Bookmark.tsx`): a row in the colour of each day's book, wider for longer reading. A missed day is a thin plain row. Its threads are in `lib/books/threads.ts` and look the same in every theme, like book spines. A new book gets its two colours there.
- Use only these two classes. Do not add paper photos, torn edges, burns, stains, curled corners or fake leather. They look like a costume, not a good book.
- Small print details are welcome: a thin double line under a chapter title, a large first letter at the start of a chapter, and page numbers at the bottom: centred on a single page, in the outer corners of an open book.
- The texture never moves by itself. When a page turns, it moves with the page.
- Dark mode is the same paper by lamplight: deep brown with a faint grain, never pure black.
- The reader has a "plain page" switch that turns the texture off, for people who find it harder to read on.

## Type

| Use | Font | Size / line height |
|---|---|---|
| Landing headline (landing page only) | Literata, 500 | 48 / 56, or 32 / 40 on phones |
| Page title | Literata, 500 | 32 / 40 |
| Section title | Literata, 500 | 22 / 30 |
| Book text | Literata, 400 | 19 / 32, at most 65 characters wide |
| Interface | Inter, 400 and 500 | 16 / 24 |
| Small text | Inter, 400 | 14 / 20, never smaller |

- For Indian languages, use Noto Serif for book text and Noto Sans for the interface, in the matching script.
- Load fonts with `next/font` so text does not jump.
- Write in sentence case. No all-caps labels.

## Space and shape

- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64. Nothing in between.
- Corners: 6 for book covers, 10 for buttons and inputs, 16 for sheets.
- Shadows only on things that float: sheets, menus and the dock.
- Buttons and icons are at least 44 × 44 to tap.
- Icons: Lucide, 1.5 stroke, one size per row. No emoji as icons.
- Design for a phone first (375 wide), then widen.
- On a phone, the main button is on the first screen, above the dock. Nobody should have to scroll to start reading.
- The app can be installed on a phone (`app/manifest.ts`). There it has no address bar, so every screen needs its own way back.

## Motion

| Name | Time | Use |
|---|---|---|
| `fast` | 120 ms | Press, hover, toggle |
| `base` | 220 ms | Tabs, menus, page changes |
| `slow` | 360 ms | Sheets, a cover gliding from its shelf to the book page |
| `open` | 720 ms | A book cover swinging open, a page turning, or the lamp lighting the page. Nothing else |

Easing: `cubic-bezier(0.22, 1, 0.36, 1)`. It starts quickly and settles softly. Things that leave the screen take about two thirds of the time they took to enter.

### The moments that matter
- **Dock:** the marker glides to the tab you tap. Each icon has one small movement of its own, played once when you point at it or arrive. Nothing zooms.
- **Page change:** the old page fades out and the new one fades in. Between tabs, it also slides 32 px in the direction you are going. Wrap every page in `PageTransition`, and give links `transitionTypes={["forward"]}` or `{["back"]}`.
- **Opening a book:** the cover glides from its shelf to the book page, then swings open to show the painting and the first words.
- **Turning a page:** the sheet lifts, bends and turns over at the spine, like paper, and follows your finger. It takes the `open` time, but the next tap never waits for it. The controls slide away while you read and come back when you tap the middle or move the mouse.
- **The lamp:** switched on, the tube blinks twice and its light spreads down the page. Switched off, the light shrinks back into the tube. Only the tube blinks, never the page.
- **The living book:** on each book page, a small 3D book in the real cover stands and waves when it arrives. It looks at the pointer, blinks twice, and moves its mouth only while it is heard. A tap opens a talk with it or its characters. In the reader it stands at the bottom right of the bar, and comes and goes with it. In a live talk, a soft circle behind it grows with the voice that is heard.
- **A reading streak:** the first time the app is opened on a new day, a small panel rises in the middle: the days in a row, the week on its shelf, and a button back into the book. It comes once more that day, when today's reading counts, after they leave the book. A new reward takes its place, with its emblem already on their own book. Never while they read, and never in Battle. Besides the end of a book and the welcome to the tour, this is the only news that stands in the middle (`Sheet` with `centred`).
- **The first visit:** the first time a reader comes to the Library on a device, a short tour (`components/help/Tour.tsx`) dims the page and lights one part at a time, with a card that says what it is for. "Skip" is on every step but the last, and Escape works too. It never starts by itself again. The question mark in the corner (`components/help/Help.tsx`) has the answers people look for, and the tour again. The streak waits until the tour is over. To add a stop, put `data-tour` on the part, its name in `stops`, and its words in every language.
- **The end of a book:** when they turn the last page, the book is celebrated before anything is asked (`components/reading/TheEnd.tsx`): its cover, the trophy, scraps of paper that fly once, and how many books that makes. Then come the choices, with three books from the same shelf and a talk with the book. The party happens once each time the book is opened. It makes no sound, as people read in quiet places.
- **Notes on a line:** a line with a voice note or a comment has dots under it and a small sign in the margin: a microphone, or a speech bubble. One tap on either opens it, with the recordings first. Nobody has to press and hold to find them. Recordings play in `components/reading/Player.tsx`, never in the browser's own player.
- **Highlighting:** the colour sweeps along the line once.
- **Pressing a button:** it shrinks to 98%.
- **Scores in Battle:** the number counts up once. Battle can be livelier, but uses the same colours and timing.

### Limits
- Animate only `transform` and `opacity`, so it stays smooth on cheaper phones. The highlight sweep can scale a coloured layer behind the text, and the lamp moves the edge of its light.
- No bouncing, spinning, parallax or looping effects.
- Never make people wait for an animation. They can tap again at any time.
- Do not animate long lists item by item.
- If the phone is set to reduce motion, use a simple fade or nothing.

## Feeling smooth

- Show grey placeholder shapes in the real layout while loading. No full-screen spinners.
- Likes, comments and highlights appear at once and save in the background. Without a connection they wait on the device, and we say so. If saving is refused, undo it and say so.
- Set image sizes in advance so nothing jumps.
- Load the next page of a book before it is needed.
- Keep the scroll position when someone goes back.

## Words

- Short, warm and plain. "Nothing here yet. Find your first book."
- Buttons say what happens: "Start reading", not "Submit".
- Errors say what went wrong and what to do next.

## Copy this into `app/globals.css`

Person 2 adds this during setup. After that, everyone uses the names.

This is Banyan. The other themes are in `app/globals.css`.

```css
:root {
  color-scheme: light;
  --paper: #F3EAD7;
  --surface: #FBF5E8;
  --ink: #2B2118;
  --muted: #655643;
  --line: #DDCFB4;
  --accent: #1F4D3A;
  --on-accent: #FFFFFF;
  --highlight: #F0D98A;
  --danger: #98291F;
  --edge: rgba(110, 74, 28, 0.16);
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cfilter id='g' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.36 0 0 0 0 0.24 0 0 0 0 0.1 0.55 0 0 0 -0.23'/%3E%3C/filter%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='3' seed='9' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.36 0 0 0 0 0.24 0 0 0 0 0.1 0.15 0 0 0 -0.06'/%3E%3C/filter%3E%3Crect width='320' height='320' filter='url(%23f)'/%3E%3Crect width='320' height='320' filter='url(%23g)'/%3E%3C/svg%3E");

  --fast: 120ms;
  --base: 220ms;
  --slow: 360ms;
  --open: 720ms;
  --glide: cubic-bezier(0.22, 1, 0.36, 1);
}

[data-theme="dark"] {
  color-scheme: dark;
  --paper: #1A1612;
  --surface: #241F19;
  --ink: #EDE3D0;
  --muted: #B0A28C;
  --line: #3A3228;
  --accent: #8CC5A8;
  --on-accent: #10241A;
  --highlight: #574818;
  --danger: #F0958D;
  --edge: rgba(0, 0, 0, 0.35);
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cfilter id='g' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.93 0 0 0 0 0.82 0 0 0 0 0.62 0.2 0 0 0 -0.08'/%3E%3C/filter%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='3' seed='9' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.93 0 0 0 0 0.82 0 0 0 0 0.62 0.05 0 0 0 -0.02'/%3E%3C/filter%3E%3Crect width='320' height='320' filter='url(%23f)'/%3E%3Crect width='320' height='320' filter='url(%23g)'/%3E%3C/svg%3E");
}

body {
  background-color: var(--paper);
  color: var(--ink);
}

.paper {
  background-color: var(--paper);
  background-image: var(--grain);
  background-size: 320px 320px;
}

.paper.page {
  background-image:
    radial-gradient(ellipse at center, transparent 62%, var(--edge) 100%),
    var(--grain);
  background-size: 100% 100%, 320px 320px;
}

.paper.plain {
  background-image: none;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after,
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Shared buttons, inputs, dropdowns (`Select.tsx`), sheets and the dock live in `components/ui/`. Never use the browser's own `<select>`. Scrollbars take their colours from `globals.css`, so do not style them again. Use those before making your own.

## Check before you merge

- [ ] Only named colours, fonts, spacing and timings from this file
- [ ] Paper texture only on the background and book page, and text is easy to read on it
- [ ] Works at 375 px wide, in light and dark
- [ ] All text comes from `lib/i18n`, in every language
- [ ] One main action on the screen
- [ ] Loading, empty and error states are designed
- [ ] Smooth on a real phone, and fine with reduced motion
- [ ] Every control can be reached and seen with the keyboard
