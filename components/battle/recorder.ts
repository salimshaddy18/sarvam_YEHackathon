/** Sarvam takes up to 30 seconds at a time, so longer talks go in parts. */
const partSeconds = 25;

/**
 * Records until the returned function is called, and sends each part as soon as
 * it is ready, in order. The function waits until the last part is sent. Its
 * `cut` sends what was said so far and keeps recording.
 */
export function record(stream: MediaStream, send: (audio: Blob) => Promise<void>) {
  let sent = Promise.resolve();
  let timer: ReturnType<typeof setTimeout>;
  let end: Promise<void> | undefined;

  const next = () => {
    const chunks: Blob[] = [];
    const began = Date.now();
    const media = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
    const over = new Promise<void>((resolve) => {
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = () => {
        const audio = new Blob(chunks, { type: media.mimeType });
        // Less than this is a click, not a word. Pure silence is an almost empty file.
        if (Date.now() - began > 600 && audio.size > 1000)
          sent = sent.then(() => send(audio));
        resolve();
      };
    });
    media.start();
    timer = setTimeout(cut, partSeconds * 1000);
    return { media, over };
  };
  const cut = () => {
    // It has already stopped if the microphone was unplugged.
    if (end || part.media.state === "inactive") return;
    clearTimeout(timer);
    const old = part;
    part = next();
    old.media.stop();
  };
  let part = next();

  const stop = () => {
    end ??= (async () => {
      clearTimeout(timer);
      // It has already stopped if the microphone was unplugged.
      if (part.media.state !== "inactive") part.media.stop();
      await part.over;
      await sent;
    })();
    return end;
  };
  return Object.assign(stop, { cut });
}
