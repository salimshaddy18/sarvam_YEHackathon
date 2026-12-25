# Design rules

Every screen follows this file, whoever builds it.

**The feeling:** a beautifully printed book. Classic, quiet and premium. Nothing shouts, and everything glides.

## Five principles

1. **The book is the hero.** Covers and text bring the colour. The interface stays calm around them.
2. **Space over boxes.** Separate things with space first, then a thin line. Use a card only when the whole thing can be tapped.
3. **One main action per screen.** Only that button uses the solid accent colour.
4. **Motion explains.** Animate to show where something came from or went. Never just to decorate.
5. **Always respond at once.** Every tap shows a reaction within 100 ms, even if the data takes longer.

## Colours

Bottle green on paper white, like a cloth-bound classic. Use the names, never raw colour codes in a component.

| Name | Light | Dark | Use |
|---|---|---|---|
| `paper` | `#FAFAF7` | `#121513` | Page background |
| `surface` | `#FFFFFF` | `#1B1F1C` | Sheets, menus, inputs |
| `ink` | `#1A1D1B` | `#ECEEEA` | Main text |
| `muted` | `#5E655F` | `#A0A8A1` | Secondary text |
| `line` | `#E3E5DF` | `#2C322E` | Thin dividers |
| `accent` | `#1F4D3A` | `#8CC5A8` | Main button, active tab, links |
| `on-accent` | `#FFFFFF` | `#10241A` | Text on the accent |
| `highlight` | `#F6E7A8` | `#4A4320` | Highlighted lines in a book |
| `danger` | `#A6322B` | `#F0958D` | Delete and errors only |

- No gradients, glows, neon or glass effects.
- Support light and dark from the start.
- Never show meaning by colour alone. Add a word or an icon.

## Type

| Use | Font | Size / line height |
|---|---|---|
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

## Motion

| Name | Time | Use |
|---|---|---|
| `fast` | 120 ms | Press, hover, toggle |
| `base` | 220 ms | Tabs, menus, page changes |
| `slow` | 360 ms | Sheets, cover opening into the book page |

Easing: `cubic-bezier(0.22, 1, 0.36, 1)`. It starts quickly and settles softly. Things that leave the screen take about two thirds of the time they took to enter.

### The moments that matter
- **Dock:** the marker glides to the tab you tap.
- **Page change:** new content fades in and rises 8 px.
- **Opening a book:** the cover moves from the Library into its place on the book page.
- **Turning a page:** the text slides sideways and follows your finger.
- **Highlighting:** the colour sweeps along the line once.
- **Pressing a button:** it shrinks to 98%.
- **Scores in Battle:** the number counts up once. Battle can be livelier, but uses the same colours and timing.

### Limits
- Animate only `transform` and `opacity`, so it stays smooth on cheaper phones. The highlight sweep can scale a coloured layer behind the text.
- No bouncing, spinning, parallax or looping effects.
- Never make people wait for an animation. They can tap again at any time.
- Do not animate long lists item by item.
- If the phone is set to reduce motion, use a simple fade or nothing.

## Feeling smooth

- Show grey placeholder shapes in the real layout while loading. No full-screen spinners.
- Likes, comments and highlights appear at once and save in the background. If saving fails, undo it and say so.
- Set image sizes in advance so nothing jumps.
- Load the next page of a book before it is needed.
- Keep the scroll position when someone goes back.

## Words

- Short, warm and plain. "Nothing here yet. Find your first book."
- Buttons say what happens: "Start reading", not "Submit".
- Errors say what went wrong and what to do next.

## Copy this into `app/globals.css`

Person 2 adds this during setup. After that, everyone uses the names.

```css
:root {
  --paper: #FAFAF7;
  --surface: #FFFFFF;
  --ink: #1A1D1B;
  --muted: #5E655F;
  --line: #E3E5DF;
  --accent: #1F4D3A;
  --on-accent: #FFFFFF;
  --highlight: #F6E7A8;
  --danger: #A6322B;

  --fast: 120ms;
  --base: 220ms;
  --slow: 360ms;
  --glide: cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-color-scheme: dark) {
  :root {
    --paper: #121513;
    --surface: #1B1F1C;
    --ink: #ECEEEA;
    --muted: #A0A8A1;
    --line: #2C322E;
    --accent: #8CC5A8;
    --on-accent: #10241A;
    --highlight: #4A4320;
    --danger: #F0958D;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Shared buttons, inputs, sheets and the dock live in `components/ui/`. Use those before making your own.

## Check before you merge

- [ ] Only named colours, fonts, spacing and timings from this file
- [ ] Works at 375 px wide, in light and dark
- [ ] One main action on the screen
- [ ] Loading, empty and error states are designed
- [ ] Smooth on a real phone, and fine with reduced motion
- [ ] Every control can be reached and seen with the keyboard
