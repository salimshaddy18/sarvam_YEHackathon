import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/library/Cover";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getAllBooks } from "@/lib/books/library";
import { fill } from "@/lib/i18n/languages";
import { getMessages } from "@/lib/i18n/server";
import type { Me } from "@/lib/session";
import { getPartners, getRelays } from "./relays";
import { RelaySteps } from "./RelaySteps";
import { StartRelay } from "./StartRelay";

/** The reading relays on the Reading tab: the open ones, and a new one. */
export async function RelaySection({
  user,
  reading,
}: {
  user: Me;
  /** Books already open, offered first. */
  reading: string[];
}) {
  const [{ relay: t }, relays, friends, books] = await Promise.all([
    getMessages(),
    getRelays(user),
    getPartners(user),
    getAllBooks(),
  ]);
  const intro = (
    <>
      <h2 className="font-serif text-section font-medium">{t.title}</h2>
      <div className="mt-4">
        <RelaySteps />
      </div>
    </>
  );
  if (!relays)
    return (
      <>
        {intro}
        <p className="mt-6 text-muted">{t.needAccount}</p>
      </>
    );

  // The book read last comes first, and books not opened yet at the end.
  const first = (slug: string) =>
    reading.includes(slug) ? reading.indexOf(slug) : reading.length;
  const start = (
    <StartRelay
      main={relays.length === 0 && reading.length > 0}
      books={[...books]
        .sort((a, b) => first(a.slug) - first(b.slug))
        .map(({ slug, title, author, cover }) => ({
          slug,
          title,
          author,
          cover,
        }))}
      friends={friends}
    />
  );

  return (
    <>
      {intro}
      {relays.length === 0 ? (
        <div className="mt-6">{start}</div>
      ) : (
        <>
          <ul className="mt-6 grid grid-cols-1 gap-4">
            {relays.map((relay) => {
              const book = books.find(({ slug }) => slug === relay.book);
              const done = relay.stage === "done";
              const place = fill(t.chapterOf, {
                n: relay.chapter + 1,
                total: relay.chapters,
              });
              return (
                <li key={relay.id}>
                  <Link
                    href={`/read/relay/${relay.id}`}
                    className={`flex items-center gap-4 rounded-control border p-4 transition-transform duration-(--fast) ease-glide active:scale-[0.98] ${relay.turn ? "border-accent bg-surface" : "border-line hover:border-muted"}`}
                  >
                    {book && (
                      <span className="w-16 shrink-0">
                        <Cover book={book} />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-section font-medium break-words">
                        {book?.title ?? relay.book}
                      </span>
                      <span className="mt-1 mb-2 block text-sm text-muted">
                        {relay.other === null
                          ? t.practice
                          : fill(t.withName, { name: relay.other })}
                        {" · "}
                        {place}
                      </span>
                      <ProgressBar
                        value={done ? 1 : relay.chapter / relay.chapters}
                        label={place}
                      />
                      <span
                        className={`mt-2 block text-sm font-medium ${relay.turn ? "text-accent" : "text-muted"}`}
                      >
                        {done
                          ? t.finished
                          : relay.turn === "explain"
                            ? t.turnExplain
                            : relay.turn === "answer"
                              ? t.turnQuiz
                              : fill(t.waiting, { name: relay.other ?? "" })}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <details className="group mt-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-accent [&::-webkit-details-marker]:hidden">
              {t.another}
              <ChevronDown
                aria-hidden
                size={20}
                strokeWidth={1.5}
                className="transition-transform duration-(--base) ease-glide group-open:rotate-180"
              />
            </summary>
            <div className="mt-2">{start}</div>
          </details>
        </>
      )}
    </>
  );
}
