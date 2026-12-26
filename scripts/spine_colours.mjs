// Finds a cloth colour for the spine of every classic, from its own cover, and
// writes lib/books/spines.json. Run: node scripts/spine_colours.mjs
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const covers = "public/editions";
const paper = [243, 234, 215];
// Covers that are only printed paper have no cloth, so they borrow one.
const spare = [
  [31, 77, 58],
  [152, 41, 31],
  [101, 86, 67],
  [58, 50, 90],
];

const light = (rgb) => {
  const [r, g, b] = rgb.map((v) =>
    v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (rgb) => (light(paper) + 0.05) / (light(rgb) + 0.05);

const spines = {};
let borrowed = 0;
for (const file of readdirSync(covers).sort()) {
  const pixels = await sharp(`${covers}/${file}`)
    .resize(48, 72, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  // Similar colours are counted together. Stronger colours count for more.
  const groups = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const strength = (Math.max(...rgb) - Math.min(...rgb)) / 255;
    // Aged paper is pale or beige, not cloth.
    if (light(rgb) > 0.4 || strength < 0.12) continue;
    const id = rgb.map((v) => v >> 5).join();
    const group = groups.get(id) ?? { weight: 0, sum: [0, 0, 0] };
    group.weight += strength;
    group.sum = group.sum.map((v, k) => v + rgb[k] * strength);
    groups.set(id, group);
  }
  const best = [...groups.values()].sort((a, b) => b.weight - a.weight)[0];
  let colour =
    best && best.weight > 60
      ? best.sum.map((v) => v / best.weight)
      : spare[borrowed++ % spare.length];
  // Dark enough for a pale title to be easy to read.
  while (contrast(colour) < 5) colour = colour.map((v) => v * 0.95);
  spines[file.replace(".jpg", "")] =
    "#" +
    colour.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}
writeFileSync("lib/books/spines.json", JSON.stringify(spines, null, 2) + "\n");
