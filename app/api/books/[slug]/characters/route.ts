import { fail, sarvamKey } from "@/app/read/sarvam";
import { getBooks } from "@/lib/books";
import { getCharacters, introduce } from "@/lib/books/characters";
import { getAllBooks } from "@/lib/books/library";
import { soundsOf } from "@/lib/books/sounds";
import { isLanguage } from "@/lib/i18n/languages";
import { messagesIn } from "@/lib/i18n/server";

/**
 * Who you can talk to in this book, in the language you want to talk in. The
 * first person to ask waits while Sarvam finds them. Then they are saved.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/books/[slug]/characters">,
) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  const { slug } = await params;
  const { language } = await request.json().catch(() => ({}));
  if (!isLanguage(language)) return fail("bad-language", 400);
  const book = (await getAllBooks()).find((known) => known.slug === slug);
  if (!book) return fail("no-book", 404);

  // The first words are in the language of the talk, not that of the app.
  const messages = messagesIn(language);
  const title =
    getBooks(language, messages).find((known) => known.slug === slug)?.title ??
    book.title;
  const people = await getCharacters(book);
  const shown = people && (await introduce(book, people, language, key));
  const sounds = soundsOf(people ?? []);
  return Response.json({
    words: messages.talk.words,
    title,
    people:
      people && shown?.map((one, index) => ({ ...one, sound: sounds[index] })),
  });
}
