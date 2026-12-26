import { ExternalLink } from "lucide-react";
import { authors } from "@/lib/books/authors";
import { getAbout } from "@/lib/books/feedback";
import type { Language } from "@/lib/i18n/languages";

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
  if (!Object.hasOwn(authors, slug)) return null;
  const { born, died, about, wiki } = authors[slug];
  const site = wiki[language] ? language : "en";
  return {
    about: about[language],
    years: born && died ? `${born}–${died}` : "",
    wikipedia: `https://${site}.wikipedia.org/wiki/${encodeURIComponent(wiki[site]!.replaceAll(" ", "_"))}`,
    member: false,
    name: null,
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
