/**
 * Saves the bookmark as a picture, sharp enough to print. The month and the
 * name stand below it.
 */
export async function saveBookmark(
  svg: SVGSVGElement,
  title: string,
  name: string,
) {
  const scale = 6;
  const { width, height } = svg.viewBox.baseVal;
  const margin = 24;
  const foot = 40;
  const source = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    }),
  );
  try {
    const picture = new Image();
    picture.src = source;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = (width + margin * 2) * scale;
    canvas.height = (height + margin * 2 + foot) * scale;
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("No canvas");
    pen.scale(scale, scale);
    pen.fillStyle = "#fbf5e8";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(picture, margin, margin, width, height);
    const serif = getComputedStyle(
      document.getElementById("reading-days") ?? document.body,
    ).fontFamily;
    pen.textAlign = "center";
    pen.fillStyle = "#2b2118";
    pen.font = `500 13px ${serif}`;
    pen.fillText(title, margin + width / 2, height + margin + 26, width + 32);
    pen.fillStyle = "#655643";
    pen.font = `400 10px ${serif}`;
    pen.fillText(name, margin + width / 2, height + margin + 44, width + 32);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw new Error("No picture");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${title} · BookedIn.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  } finally {
    URL.revokeObjectURL(source);
  }
}
