import { ExternalLink } from "lucide-react";
import { authors } from "@/lib/books/authors";
import { getAbout } from "@/lib/books/feedback";
import { getWriter } from "@/lib/books/writers";
import { isLanguage, languages, type Language } from "@/lib/i18n/languages";

export type AuthorInfo = {
  about: string;
  /** "1775–1817", or empty when nobody knows. */
  years: string;
  wikipedia: string | null;
  /** They have an account here. */
  member: boolean;
  /** Only for accounts. The names of classic authors come from their books. */
  name: string | null;
};

const accountId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Who this author is. Null when there is no such author. */
export async function getAuthor(
  slug: string,
  language: Language,
): Promise<AuthorInfo | null> {
  if (accountId.test(slug)) {
    const found = await getAbout(slug);
    return found && { ...found, years: "", wikipedia: null, member: true };
  }
  const known = Object.hasOwn(authors, slug);
  const writer = slug.startsWith("w-") ? await getWriter(slug) : null;
  if (!known && !writer) return null;
  const { born, died, about, wiki } = writer ?? authors[slug];
  const site = wiki[language]
    ? language
    : Object.keys(languages).find((code) => isLanguage(code) && wiki[code]);
  return {
    about: about[language] ?? about.en ?? "",
    years: born && (died || writer) ? `${born}–${died ?? ""}` : "",
    wikipedia:
      site && isLanguage(site)
        ? `https://${site}.wikipedia.org/wiki/${encodeURIComponent(wiki[site]!.replaceAll(" ", "_"))}`
        : null,
    member: false,
    name: writer?.name ?? null,
  };
}

export function WikipediaLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
    >
      {label}
      <ExternalLink aria-hidden size={16} strokeWidth={1.5} />
    </a>
  );
}
