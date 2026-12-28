// Draws a finished story as one long page of a book. It is made on the player's
// own device, with the fonts and colours of the page.

const width = 1080;
const edge = 96;
const room = width - 2 * edge;

type Line = {
  /** Words to mark are the secret ones. */
  words: { text: string; marked?: boolean }[];
  size: number;
  family?: "serif" | "sans";
  fill?: string;
  middle?: boolean;
  /** Space above it. */
  gap: number;
  /** A line above and below it, for the twist. */
  ruled?: boolean;
};

export const plain = (text: string) => text.split(/\s+/).filter(Boolean).map((word) => ({ text: word }));

export async function drawStory(frame: HTMLElement, lines: Line[], name: string): Promise<File> {
  /** A colour of the theme, worked out by the browser so the canvas can use it. */
  const colour = (token: string) => {
    frame.style.color = `var(--${token})`;
    const { color } = getComputedStyle(frame);
    frame.style.color = "";
    return color;
  };
  const families = {
    serif: getComputedStyle(document.querySelector("h1")!).fontFamily,
    sans: getComputedStyle(document.body).fontFamily,
  };
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d")!;
  const font = (line: Line) => `500 ${line.size}px ${families[line.family ?? "serif"]}`;

  // First find where every word goes, then how tall the page has to be.
  const placed: { text: string; x: number; y: number; wide: number; marked?: boolean; line: Line }[] = [];
  const rules: number[] = [];
  let y = edge + 48;
  for (const line of lines) {
    pen.font = font(line);
    await document.fonts.load(pen.font, line.words.map((word) => word.text).join(" "));
    const space = pen.measureText(" ").width;
    const step = line.size * 1.6;
    y += line.gap;
    if (line.ruled) rules.push(y - 24);
    let row: typeof placed = [];
    let x = 0;
    const end = () => {
      const shift = edge + (line.middle ? (room - (x - space)) / 2 : 0);
      placed.push(...row.map((word) => ({ ...word, x: word.x + shift })));
      row = [];
      x = 0;
      y += step;
    };
    for (const word of line.words) {
      const wide = Math.min(room, pen.measureText(word.text).width);
      if (x && x + wide > room) end();
      row.push({ ...word, x, y: y + step / 2, wide, line });
      x += wide + space;
    }
    if (row.length) end();
    if (line.ruled) {
      y += 24;
      rules.push(y);
    }
  }
  canvas.width = width;
  canvas.height = Math.ceil(y + edge + 48);

  pen.fillStyle = colour("paper");
  pen.fillRect(0, 0, width, canvas.height);
  pen.strokeStyle = colour("accent");
  for (const [inset, thick] of [[24, 16], [48, 3]]) {
    pen.lineWidth = thick;
    pen.strokeRect(inset, inset, width - 2 * inset, canvas.height - 2 * inset);
  }
  pen.lineWidth = 3;
  for (const at of rules) {
    pen.beginPath();
    pen.moveTo(edge, at);
    pen.lineTo(width - edge, at);
    pen.stroke();
  }
  pen.textBaseline = "middle";
  for (const { text, x, y: at, wide, marked, line } of placed) {
    if (marked) {
      pen.fillStyle = colour("highlight");
      pen.fillRect(x - 6, at - line.size * 0.7, wide + 12, line.size * 1.4);
    }
    pen.font = font(line);
    pen.fillStyle = colour(line.fill ?? "ink");
    pen.fillText(text, x, at, room);
  }

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("No picture");
  return new File([blob], name, { type: "image/png" });
}
