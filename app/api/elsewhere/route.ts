import { fail } from "@/app/read/sarvam";
import { leastLetters, mostLetters } from "@/lib/books/elsewhere";
import { searchElsewhere } from "@/lib/books/elsewhere-store";
import { getUser } from "@/lib/session";

/** Books we do not have, for a search in the Library. */
export async function GET(request: Request) {
  if (!(await getUser())) return fail("forbidden", 401);
  const words =
    new URL(request.url).searchParams
      .get("q")
      ?.trim()
      .replace(/\s+/g, " ")
      .toLowerCase() ?? "";
  if (words.length < leastLetters || words.length > mostLetters)
    return fail("bad-search", 400);
  const books = await searchElsewhere(words);
  return books ? Response.json({ books }) : fail("elsewhere", 502);
}
