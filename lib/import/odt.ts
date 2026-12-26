/** Finds one file inside a zip file, which is what an .odt really is. */
async function unzip(file: File, wanted: string) {
  const bytes = await file.arrayBuffer();
  const view = new DataView(bytes);
  // The list of files is at the end, after a comment of up to 65,535 letters.
  let end = bytes.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error("Not a zip file");
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(
      new Uint8Array(bytes, at + 46, nameLength),
    );
    if (name === wanted) {
      const size = view.getUint32(at + 20, true);
      const start = view.getUint32(at + 42, true);
      const from =
        start +
        30 +
        view.getUint16(start + 26, true) +
        view.getUint16(start + 28, true);
      const data = new Blob([new Uint8Array(bytes, from, size)]);
      if (view.getUint16(at + 10, true) === 0) return data.text();
      return new Response(
        data.stream().pipeThrough(new DecompressionStream("deflate-raw")),
      ).text();
    }
    at +=
      46 +
      nameLength +
      view.getUint16(at + 30, true) +
      view.getUint16(at + 32, true);
  }
  throw new Error("No text inside");
}

/** Reads an OpenDocument text file. Its headings are real, so we can trust them. */
export async function readOdt(file: File) {
  const xml = new DOMParser().parseFromString(
    await unzip(file, "content.xml"),
    "application/xml",
  );
  const textOf = (node: Node): string =>
    [...node.childNodes]
      .map((child) => {
        if (child.nodeType === Node.TEXT_NODE) return child.textContent ?? "";
        switch ((child as Element).localName) {
          case "s":
          case "tab":
            return " ";
          case "line-break":
            return "\n";
          case "note":
          case "annotation":
            return "";
          default:
            return textOf(child);
        }
      })
      .join("");
  const parts = [...xml.getElementsByTagName("*")].filter(
    ({ nodeName, parentElement }) =>
      (nodeName === "text:h" || nodeName === "text:p") &&
      !parentElement?.closest("*|table-of-content, *|note, *|annotation"),
  );
  const levels = parts.flatMap((part) =>
    part.localName === "h"
      ? [Number(part.getAttribute("text:outline-level") ?? 1)]
      : [],
  );
  // One heading at the top level is the title. The chapters are below it.
  const top = Math.min(...levels);
  const level =
    levels.filter((each) => each === top).length > 1 || new Set(levels).size < 2
      ? top
      : Math.min(...levels.filter((each) => each > top));
  return {
    text: parts
      .map((part) => {
        const text = textOf(part).trim();
        const starts =
          part.localName === "h" &&
          Number(part.getAttribute("text:outline-level") ?? 1) <= level;
        return text && starts
          ? `# ${text.replace(/\s+/g, " ").slice(0, 78)}`
          : text;
      })
      .filter(Boolean)
      .join("\n\n"),
    marked: levels.length > 1,
  };
}
