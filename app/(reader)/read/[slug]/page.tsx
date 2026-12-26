import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Reader } from "@/components/reading/Reader";
import { moodOf } from "@/components/reading/voices";
import { getAllBooks } from "@/lib/books/library";
import { getBookText, getChapter } from "@/lib/books/text";
import { getPlaces } from "@/lib/progress";
import { parseSettings, settingsCookie } from "@/lib/reader-settings";
import { requireUser } from "@/lib/session";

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
}: PageProps<"/read/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const book = await findBook(slug);
  const text = (await getBookText(slug)) ?? notFound();

  const places = await getPlaces(user);
  const place = places[slug];
  // Reading a finished book again starts from the beginning.
  const paragraph =
    place && place.page < text.pages.length
      ? Math.min(place.paragraph, text.paragraphs.length - 1)
      : 0;
  const chapter = text.chapters.findLastIndex(
    ({ start }) => start <= paragraph,
  );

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
      firstTime={Object.keys(places).length === 0}
      firstSettings={parseSettings(
        (await cookies()).get(settingsCookie)?.value,
      )}
    />
  );
}
