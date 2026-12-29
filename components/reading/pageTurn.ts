/*
 * Turns a page like paper. A copy of the page is cut into narrow strips, each
 * hinged to the one before, so the sheet bends as it goes over. Below it lies
 * the real text, already on the page we are going to.
 *
 * "Earlier" and "later" are the two spreads. Going back is the same movement
 * played the other way.
 */

/** One screen of one chapter. */
export type Spot = { pane: HTMLElement; screen: number };

export type PageTurn = {
  /** Follows a finger that has moved this many pixels. */
  drag(pixels: number): void;
  /** Finishes the turn, or lays the page back down. */
  settle(turned: boolean, done?: () => void): void;
  /** Clears it away at once. */
  stop(): void;
};

const duration = 720; // --open
const shortest = 220; // --base
const radians = Math.PI / 180;

function element(className: string, style: Partial<CSSStyleDeclaration> = {}) {
  const made = document.createElement("div");
  made.className = className;
  Object.assign(made.style, style);
  return made;
}

/**
 * A copy of one screen. It holds only the paragraphs on that screen, because
 * laying out a whole chapter again would make a phone stutter. A spacer puts
 * the first paragraph at the height it had.
 */
function copyScreen({ pane, screen }: Spot, width: number, perScreen: number) {
  const columns = pane.firstElementChild as HTMLElement;
  const origin = columns.getBoundingClientRect();
  const pitch = width / perScreen;
  const columnOf = (rect: DOMRect) =>
    Math.floor((rect.left - origin.left) / pitch + 0.01);
  const from = screen * perScreen;

  const copy = columns.cloneNode(false) as HTMLElement;
  let firstColumn = from;
  for (const child of columns.children) {
    const rects = child.getClientRects();
    if (rects.length === 0) continue;
    if (columnOf(rects[rects.length - 1]) < from) continue;
    if (columnOf(rects[0]) >= from + perScreen) break;
    const piece = child.cloneNode(true) as HTMLElement;
    if (!copy.firstChild) {
      firstColumn = columnOf(rects[0]);
      copy.append(element("", { height: `${rects[0].top - origin.top}px` }));
      piece.style.marginTop = "0";
      piece.style.textIndent = getComputedStyle(child).textIndent;
    }
    copy.append(piece);
  }
  copy.style.transform = `translateX(${(firstColumn - from) * pitch}px)`;

  const view = element("absolute inset-y-0", { width: `${width}px` });
  view.append(copy, element("book-fold"));
  // The page numbers are printed on the paper, so they turn with it.
  for (let side = 0; side < perScreen; side++) {
    const number = pane.querySelector(`[data-side="${from + side}"]`);
    if (!number) continue;
    const printed = number.cloneNode(true) as HTMLElement;
    printed.style.left = `${side * pitch}px`;
    printed.style.width = `${pitch}px`;
    view.append(printed);
  }
  // So do the signs in the margin.
  for (const sign of pane.querySelectorAll<HTMLElement>(
    `[data-flag="${screen}"]`,
  )) {
    const drawn = sign.cloneNode(true) as HTMLElement;
    drawn.style.left = `${sign.dataset.left}px`;
    view.append(drawn);
  }
  // So does a bookmark left in this page.
  const ribbon = pane.querySelector(`[data-ribbon="${screen}"][data-marked]`);
  if (ribbon) {
    const hanging = ribbon.cloneNode(true) as HTMLElement;
    hanging.style.left = "0";
    view.append(hanging);
  }
  return view;
}

export function startPageTurn({
  layer,
  from,
  to,
  by,
  plain,
}: {
  /** An empty box exactly over the book. */
  layer: HTMLElement;
  from: Spot;
  to: Spot;
  by: 1 | -1;
  plain: boolean;
}): PageTurn {
  const box = layer.getBoundingClientRect();
  const width = box.width;
  const columns = from.pane.firstElementChild as HTMLElement;
  const perScreen = Number(getComputedStyle(columns).columnCount) || 1;
  const spread = perScreen === 2;
  const leafWidth = width / perScreen;
  const spine = width - leafWidth;
  const strips = spread ? 8 : 6;
  const stripWidth = leafWidth / strips;

  const [earlier, later] = (by === 1 ? [from, to] : [to, from]).map((spot) =>
    copyScreen(spot, width, perScreen),
  );

  /** A piece of paper showing the part of a page that starts at `left`. */
  const paper = (view: HTMLElement, left: number, size: number) => {
    const face = element(`paper page-face ${plain ? "plain" : ""}`, {
      width: `${size}px`,
      // Keeps the grain in line with the paper underneath.
      backgroundPosition: `${-(box.left + left)}px ${-box.top}px`,
    });
    const text = view.cloneNode(true) as HTMLElement;
    text.style.left = `${-left}px`;
    face.append(text);
    return face;
  };

  // The half of the old spread that stays put until the sheet covers it.
  const still =
    by === 1
      ? spread && paper(earlier, 0, leafWidth)
      : paper(later, spine, leafWidth);
  if (still) {
    still.style.left = by === 1 ? "0" : `${spine}px`;
    layer.append(still);
  }

  const shadows = [
    element("page-shadow", { left: `${spine}px`, width: `${leafWidth}px` }),
  ];
  if (spread)
    shadows.push(
      element("page-shadow", {
        left: "0",
        width: `${leafWidth}px`,
        transform: "scaleX(-1)",
      }),
    );
  layer.append(...shadows);

  const hinges: HTMLElement[] = [];
  const shades: HTMLElement[][][] = [];
  let parent = layer;
  for (let i = 0; i < strips; i++) {
    const hinge = element("page-strip", {
      left: `${i === 0 ? spine : stripWidth}px`,
      width: `${stripWidth}px`,
    });
    // A little more on each side, so no light shows between strips.
    const size = stripWidth + 2;
    const front = paper(earlier, spine + i * stripWidth - 1, size);
    const faces = [front];
    if (spread) {
      const back = paper(later, spine - (i + 1) * stripWidth - 1, size);
      back.style.transform = "rotateY(180deg)";
      faces.push(back);
    }
    // Two slopes of shade per face, one for each edge. Together they blend
    // from strip to strip. The back is mirrored, so its slopes swap.
    shades.push(
      faces.map((face, side) => {
        face.style.left = "-1px";
        const slopes = [element("page-shade"), element("page-shade")];
        slopes[1].style.transform = "scaleX(-1)";
        face.append(...slopes);
        hinge.append(face);
        return side === 0 ? slopes : slopes.reverse();
      }),
    );
    hinges.push(hinge);
    parent.append(hinge);
    parent = hinge;
  }

  let frame = 0;
  let turned = 0;

  function draw(amount: number) {
    turned = amount;
    // 0 lies flat on the right, 1 has gone all the way over.
    const over = by === 1 ? amount : 1 - amount;
    const middle = over * (spread ? 180 : 95);
    // The free edge is pulled ahead first, then drags behind as it falls.
    const bend = spread
      ? 26 * Math.sin(2 * Math.PI * over)
      : 28 * Math.sin(Math.PI * over);
    const angles = hinges.map(
      (_, i) => middle + bend * ((2 * i) / (strips - 1) - 1),
    );
    const dark = (angle: number) =>
      String(0.24 * Math.max(0, Math.sin(angle * radians)));
    hinges.forEach((hinge, i) => {
      const angle = angles[i];
      const before = angles[i - 1] ?? 0;
      hinge.style.transform = `rotateY(${before - angle}deg)`;
      const inner = dark((angle + (angles[i - 1] ?? angle)) / 2);
      const outer = dark((angle + (angles[i + 1] ?? angle)) / 2);
      for (const [near, far] of shades[i]) {
        near.style.opacity = inner;
        far.style.opacity = outer;
      }
    });
    shadows[0].style.opacity = String(1 - over);
    if (shadows[1]) shadows[1].style.opacity = String(over);
  }

  function stop() {
    cancelAnimationFrame(frame);
    layer.replaceChildren();
  }

  draw(0);

  return {
    drag(pixels) {
      const part = Math.min(1, Math.max(0, pixels / width));
      // Chosen so the edge of the sheet stays under the finger.
      const angle = spread
        ? Math.acos(1 - 2 * part) / Math.PI
        : (by === 1 ? Math.acos(1 - part) : Math.asin(part)) / (Math.PI / 2);
      draw(Math.min(0.98, angle));
    },
    settle(finish, done) {
      const start = turned;
      const end = finish ? 1 : 0;
      const time = Math.max(shortest, duration * Math.abs(end - start));
      let began = 0;
      const step = (now: number) => {
        began ||= now;
        const t = Math.min(1, (now - began) / time);
        const eased = 0.6 * t * t * (3 - 2 * t) + 0.4 * (1 - (1 - t) ** 3);
        draw(start + (end - start) * eased);
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          stop();
          done?.();
        }
      };
      frame = requestAnimationFrame(step);
    },
    stop,
  };
}
