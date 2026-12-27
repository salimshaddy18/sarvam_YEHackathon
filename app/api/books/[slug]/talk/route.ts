import { fail, sarvamKey } from "@/app/read/sarvam";
import { getCharacters } from "@/lib/books/characters";
import { getAllBooks } from "@/lib/books/library";
import { answer, type Said } from "@/lib/books/talk";
import { getBookText } from "@/lib/books/text";
import { isLanguage } from "@/lib/i18n/languages";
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
  // The model wants the reader to speak first and last, in turns.
  while (said.length > 0 && !said[0].mine) said.shift();
  return said.length > 0 &&
    said.every(
      ({ mine, text }, index) =>
        text &&
        text.length <= (mine ? 500 : 1200) &&
        mine === (index % 2 === 0),
    ) &&
    said.at(-1)!.mine
    ? said
    : null;
}

/** One answer from the book, or from one of its characters. */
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
  const person =
    who === null ? null : (await getCharacters(book))?.[Number(who)];
  if (person === undefined) return fail("no-person", 400);

  // The local test account is not in the database, so nobody counts for it.
  if (user.id) {
    const { data, error } = (await (
      await getSupabase()
    )?.rpc("count_book_talk")) ?? { data: null, error: null };
    if (error || data === null) return fail("not-counted", 503);
    if (!data) return fail("enough", 429);
  }

  const reply = await answer({
    book,
    text,
    page: (await getProgress(user))[slug] ?? 0,
    who: person,
    language,
    said,
    key,
  });
  return reply ? Response.json({ reply }) : fail("sarvam", 502);
}
