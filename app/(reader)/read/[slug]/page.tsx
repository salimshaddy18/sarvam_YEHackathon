import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Reader } from "@/components/reading/Reader";
import { getRelays } from "@/components/reading/relay/relays";
import { moodOf } from "@/components/reading/voices";
import { getAllBooks } from "@/lib/books/library";
import { getBookText, getChapter } from "@/lib/books/text";
import { getPlaces } from "@/lib/progress";
import { parseSettings, settingsCookie } from "@/lib/reader-settings";
import { requireMe, requireUser } from "@/lib/session";

async function findBook(slug: string) {
  const books = await getAllBooks();
  return books.find((book) => book.slug === slug) ?? notFound();
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[slug]">): Promise<Metadata> {
  const book = await findBook((await params).slug);
  return { title: `${book.title} · BookedIn` };
}

/** The book, full screen. It sits outside the app layout: no header, no dock. */
export default async function ReaderPage({
  params,
  searchParams,
}: PageProps<"/read/[slug]">) {
  const { slug } = await params;
  const { relay: asked } = await searchParams;
  const me = await requireMe();
  const [user, book, found, places, relays] = await Promise.all([
    requireUser(),
    findBook(slug),
    getBookText(slug),
    getPlaces(me),
    getRelays(me),
  ]);
  const text = found ?? notFound();
  // The chapter they have to explain in a relay, to do beside the book.
  const explaining = relays?.filter(
    ({ book, turn, chapter }) =>
      book === slug && turn === "explain" && chapter < text.chapters.length,
  );
  const fromRelay = explaining?.find(({ id }) => id === asked);
  const relay = fromRelay ?? explaining?.[0];
  const place = places[slug];
  // Reading a finished book again starts from the beginning.
  const resting =
    place && place.page < text.pages.length
      ? Math.min(place.paragraph, text.paragraphs.length - 1)
      : 0;
  const chapterOf = (paragraph: number) =>
    text.chapters.findLastIndex(({ start }) => start <= paragraph);
  // From a relay, the book opens at the chapter to explain.
  const paragraph =
    fromRelay && chapterOf(resting) !== fromRelay.chapter
      ? text.chapters[fromRelay.chapter].start
      : resting;
  const chapter = chapterOf(paragraph);

  return (
    <Reader
      slug={slug}
      title={book.title}
      language={book.textLanguage}
      mood={moodOf(book)}
      username={user.username}
      onDevice={user.id === null}
      chapters={text.chapters}
      pages={text.pages}
      firstChapter={getChapter(text, chapter)!}
      firstParagraph={paragraph}
      relay={relay && { id: relay.id, chapter: relay.chapter }}
      relayOpen={Boolean(fromRelay)}
      firstTime={Object.keys(places).length === 0}
      firstSettings={parseSettings(
        (await cookies()).get(settingsCookie)?.value,
      )}
    />
  );
}
