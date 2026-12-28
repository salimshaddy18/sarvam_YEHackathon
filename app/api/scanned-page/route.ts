import { fail, sarvamKey } from "@/app/read/sarvam";
import { isLanguage } from "@/lib/i18n/languages";
import { readScan } from "@/lib/import/read-scan";
import { canPublish, getUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

// Sarvam reads a page as a job, which we wait for.
export const maxDuration = 60;

const maxBytes = 4 * 1024 * 1024;

/** The words on one scanned page of a book someone is adding. */
export async function POST(request: Request) {
  const key = await sarvamKey(request);
  if (typeof key !== "string") return key;
  const user = await getUser();
  if (!user || !canPublish(user)) return fail("forbidden", 403);
  if (Number(request.headers.get("content-length")) > maxBytes)
    return fail("too-big", 413);
  const form = await request.formData().catch(() => null);
  const picture = form?.get("page");
  const language = form?.get("language");
  if (
    !(picture instanceof File) ||
    picture.type !== "image/jpeg" ||
    picture.size === 0 ||
    picture.size > maxBytes ||
    !isLanguage(language)
  )
    return fail("bad-page", 400);

  // A page counts as one answer from a book, so nobody can spend without end.
  const { data, error } = (await (
    await getSupabase()
  )?.rpc("count_book_talk")) ?? { data: null, error: null };
  if (error || data === null) return fail("not-counted", 503);
  if (!data) return fail("enough", 429);

  const blocks = await readScan(picture, language, key);
  return blocks ? Response.json({ blocks }) : fail("sarvam", 502);
}
