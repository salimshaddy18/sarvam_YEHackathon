import Link from "next/link";
import { getAllBooks } from "@/lib/books/library";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import type { User } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { StartRelay } from "./StartRelay";

type Name = { username: string };

/** The reading relays on the Reading tab: the open ones, and a new one. */
export async function RelaySection({
  user,
  reading,
}: {
  user: User;
  /** Books already open, offered first. */
  reading: string[];
}) {
  const messages = await getMessages();
  const t = messages.relay;
  const me = user.id;
  const supabase = me ? await getSupabase() : null;

  const heading = (
    <>
      <h2 className="font-serif text-section font-medium">{t.title}</h2>
      <p className="mt-2 text-muted">{t.pitch}</p>
    </>
  );
  if (!me || !supabase)
    return (
      <section className="mt-12">
        {heading}
        <p className="mt-2 text-muted">{t.needAccount}</p>
      </section>
    );

  const [relays, links, books] = await Promise.all([
    supabase
      .from("relays")
      .select(
        "id, book, chapter, chapters, creator, partner, teacher, stage, from:profiles!relays_creator_fkey(username), to:profiles!relays_partner_fkey(username)",
      )
      .order("updated_at", { ascending: false }),
    supabase
      .from("friendships")
      .select(
        "requester, addressee, from:profiles!friendships_requester_fkey(username), to:profiles!friendships_addressee_fkey(username)",
      )
      .eq("status", "accepted"),
    getAllBooks(),
  ]);
  // Until the migration is run there is nothing to show.
  if (relays.error) return null;

  const friends = (
    (links.data ?? []) as unknown as {
      requester: string;
      addressee: string;
      from: Name;
      to: Name;
    }[]
  ).map((link) =>
    link.requester === me
      ? { id: link.addressee, name: link.to.username }
      : { id: link.requester, name: link.from.username },
  );
  const first = (slug: string) => (reading.includes(slug) ? 0 : 1);

  return (
    <section className="mt-12">
      {heading}
      <ul className="mt-2 divide-y divide-line">
        {(
          relays.data as unknown as (Omit<
            NonNullable<typeof relays.data>[number],
            "from" | "to"
          > & { from: Name; to: Name })[]
        ).map((relay) => {
          const title =
            books.find(({ slug }) => slug === relay.book)?.title ?? relay.book;
          const other = (relay.creator === me ? relay.to : relay.from).username;
          const alone = relay.creator === relay.partner;
          const listener =
            relay.teacher === relay.creator ? relay.partner : relay.creator;
          const mine =
            (relay.stage === "explain" && relay.teacher === me) ||
            (relay.stage === "answer" && listener === me);
          return (
            <li key={relay.id}>
              <Link
                href={`/read/relay/${relay.id}`}
                className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2"
              >
                <span className="min-w-0">
                  <span className="font-medium text-accent">{title}</span>
                  <span className="block text-sm text-muted">
                    {alone ? t.practice : fill(t.withName, { name: other })}
                    {" · "}
                    {fill(t.chapterOf, {
                      n: relay.chapter + 1,
                      total: relay.chapters,
                    })}
                  </span>
                </span>
                <span className="text-sm font-medium">
                  {relay.stage === "done"
                    ? t.finished
                    : mine
                      ? t.yourTurn
                      : fill(t.waiting, { name: other })}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <StartRelay
        books={[...books]
          .sort((a, b) => first(a.slug) - first(b.slug))
          .map(({ slug, title }) => ({ slug, title }))}
        friends={friends}
      />
    </section>
  );
}
