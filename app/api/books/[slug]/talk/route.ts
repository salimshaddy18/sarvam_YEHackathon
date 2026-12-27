import { fail, sarvamKey } from "@/app/read/sarvam";
import { getBooks } from "@/lib/books";
import { getCharacters, introduce } from "@/lib/books/characters";
import { getAllBooks } from "@/lib/books/library";
import { answer, type Said } from "@/lib/books/talk";
import { getBookText } from "@/lib/books/text";
import { isLanguage } from "@/lib/i18n/languages";
import { messagesIn } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { getUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/** Enough to follow a talk, and never a long bill. */
const mostLines = 9;

function readSaid(value: unknown): Said[] | null {
  if (!Array.isArray(value)) return null;
  const said = value.slice(-mostLines).map((one) => ({
    mine: one?.mine === true,
    text: typeof one?.text === "string" ? one.text.trim() : "",
  }));
  // They take turns, and the reader spoke last. An empty talk asks for a greeting.
  return said.every(
    ({ mine, text }, index) =>
      text &&
      text.length <= (mine ? 500 : 1200) &&
      mine === ((said.length - index) % 2 === 1),
  )
    ? said
    : null;
}

/** One answer or greeting from the book, or from one of its characters. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/books/[slug]/talk">,
) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  const { slug } = await params;
  const { who, language, said: sent } = await request.json().catch(() => ({}));
  const said = readSaid(sent);
  if (!said || !isLanguage(language)) return fail("bad-text", 400);
  const [user, books, text] = await Promise.all([
    getUser(),
    getAllBooks(),
    getBookText(slug),
  ]);
  const book = books.find((known) => known.slug === slug);
  if (!user || !book || !text) return fail("no-book", 404);
  const people = await getCharacters(book);
  const person = who === null ? null : people?.[Number(who)];
  if (person === undefined) return fail("no-person", 400);

  // The local test account is not in the database, so nobody counts for it.
  if (user.id) {
    const { data, error } = (await (
      await getSupabase()
    )?.rpc("count_book_talk")) ?? { data: null, error: null };
    if (error || data === null) return fail("not-counted", 503);
    if (!data) return fail("enough", 429);
  }

  const shown = await introduce(book, people ?? [], language, key);
  const messages = messagesIn(language);
  const title = getBooks(language, messages).find(
    (known) => known.slug === slug,
  )?.title;
  const spellings =
    language === book.textLanguage
      ? []
      : [
          ...(title ? [`${book.originalTitle} = ${title}`] : []),
          ...shown.map(({ name }, index) => `${people![index].name} = ${name}`),
        ];

  const reply = await answer({
    book,
    text,
    page: (await getProgress(user))[slug] ?? 0,
    who: person,
    spokenName: person ? shown[Number(who)]?.name : undefined,
    spellings,
    words: messages.talk.words,
    language,
    said,
    key,
  });
  return reply ? Response.json({ reply }) : fail("sarvam", 502);
}
