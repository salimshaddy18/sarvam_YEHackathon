// Draws a result as a picture, like the cover of a cloth-bound book. It is made
// on the player's own device, with the fonts and colours of the page.

const width = 1080;
const height = 1350;

/** The character as an image, with the colours of its classes written in. */
async function stickerOf(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll("*")];
  [copy, ...copy.querySelectorAll("*")].forEach((part, i) => {
    const style = getComputedStyle(from[i]);
    part.removeAttribute("class");
    for (const name of ["fill", "stroke", "opacity"]) part.setAttribute(name, style.getPropertyValue(name));
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // Room for the parts that reach outside their box.
  copy.setAttribute("viewBox", "-14 -14 128 128");
  copy.setAttribute("width", "512");
  copy.setAttribute("height", "512");
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}

export async function drawResult(result: {
  art: SVGSVGElement;
  game: string;
  headline: string;
  points: number;
  /** "{points} points" */
  unit: string;
  badge: string;
  topic: string;
  quote: string;
  dare: string;
  site: string;
}): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d")!;
  // The character is always in daylight colours, so the picture is too.
  // The character has colours of its own, so ask what is around it.
  const frame = result.art.parentElement!;
  const ink = frame.style;
  /** A colour of the theme, worked out by the browser so the canvas can use it. */
  const colour = (name: string) => {
    ink.color = `var(--${name})`;
    const { color } = getComputedStyle(frame);
    ink.color = "";
    return color;
  };
  const serif = getComputedStyle(document.querySelector("h1")!).fontFamily;
  const sans = getComputedStyle(document.body).fontFamily;
  pen.textAlign = "center";
  pen.textBaseline = "middle";

  /** Writes text around the middle, smaller if it needs to be. Returns where it ended. */
  const write = async (
    text: string,
    top: number,
    { size, family = serif, fill = "on-accent", lines = 1, room = 840, tall = Infinity }: {
      size: number; family?: string; fill?: string; lines?: number; room?: number; tall?: number;
    },
  ) => {
    let rows: string[] = [];
    let fits = false;
    for (; !fits; size -= 4) {
      pen.font = `500 ${size}px ${family}`;
      await document.fonts.load(pen.font, text);
      rows = [""];
      for (const word of text.split(/\s+/)) {
        const longer = `${rows.at(-1)} ${word}`.trim();
        if (pen.measureText(longer).width <= room) rows[rows.length - 1] = longer;
        else rows.push(word);
      }
      rows = rows.filter(Boolean);
      fits = size <= 28 || (rows.length <= lines && rows.length * size * 1.4 <= tall && rows.every((row) => pen.measureText(row).width <= room));
      if (fits) break;
    }
    pen.fillStyle = colour(fill);
    const step = size * 1.4;
    rows.slice(0, lines).forEach((row, i) => pen.fillText(row, width / 2, top + step * (i + 0.5), room));
    return top + step * Math.min(rows.length, lines);
  };

  // The cloth cover, with a double gold line around it
  pen.fillStyle = colour("accent");
  pen.fillRect(0, 0, width, height);
  pen.strokeStyle = colour("highlight");
  for (const [inset, thick] of [[40, 8], [60, 2]]) {
    pen.lineWidth = thick;
    pen.strokeRect(inset, inset, width - 2 * inset, height - 2 * inset);
  }
  pen.fillStyle = colour("highlight");
  for (const x of [60, width - 60])
    for (const y of [60, height - 60]) {
      pen.save();
      pen.translate(x, y);
      pen.rotate(Math.PI / 4);
      pen.fillRect(-16, -16, 32, 32);
      pen.restore();
    }

  await write("BookedIn", 96, { size: 48, fill: "highlight" });
  await write(result.game, 164, { size: 40, family: sans });

  // The character on a paper medal
  const small = Boolean(result.quote);
  const radius = small ? 120 : 210;
  const middle = (small ? 240 : 256) + radius;
  pen.beginPath();
  pen.arc(width / 2, middle, radius, 0, Math.PI * 2);
  pen.fillStyle = colour("paper");
  pen.fill();
  pen.lineWidth = 8;
  pen.stroke();
  const side = radius * 1.75;
  pen.drawImage(await stickerOf(result.art), width / 2 - side / 2, middle - side / 2, side, side);

  let y = middle + radius + 24;
  if (result.headline) y = await write(result.headline, y, { size: small ? 72 : 88 });
  if (small) {
    const points = result.unit.replace("{points}", String(result.points));
    y = await write(points, y, { size: 64, fill: "highlight" });
  } else {
    // The number on its own, with the word for points below it
    y = await write(String(result.points), y - 8, { size: 176, fill: "highlight" });
    y = await write(result.unit.replace("{points}", "").trim(), y - 24, { size: 40, family: sans });
  }
  if (result.badge) {
    pen.font = `500 40px ${sans}`;
    await document.fonts.load(pen.font, result.badge);
    const wide = pen.measureText(result.badge).width + 64;
    pen.fillStyle = colour("highlight");
    pen.beginPath();
    pen.roundRect((width - wide) / 2, y + 16, wide, 72, 36);
    pen.fill();
    pen.fillStyle = colour("ink");
    pen.fillText(result.badge, width / 2, y + 53);
    y += 88;
  }
  if (result.quote) {
    y = await write(result.topic, y + 24, { size: 36, family: sans, lines: 2, fill: "highlight" });
    await write(`“${result.quote}”`, y + 8, { size: 44, lines: 5, tall: height - 232 - y });
  }
  await write(result.dare, height - 216, { size: 56 });
  await write(result.site, height - 134, { size: 36, family: sans, fill: "highlight" });

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("No picture");
  return new File([blob], "bookedin-battle.png", { type: "image/png" });
}
