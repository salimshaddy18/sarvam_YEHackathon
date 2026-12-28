import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  BookActions,
  PersonActions,
  RemoveWords,
} from "@/components/admin/Actions";
import { Rating } from "@/components/author/Rating";
import { Cover } from "@/components/library/Cover";
import { Button, buttonStyle } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import {
  getBookDesk,
  getOverview,
  getPeople,
  getWords,
  perPage,
  requireAdmin,
} from "@/lib/admin";
import { getAllBooks, getHiddenBooks } from "@/lib/books/library";
import type { Book } from "@/lib/books";
import { formatDate, localeOf } from "@/lib/i18n/format";
import { fill, type Language } from "@/lib/i18n/languages";
import type { Messages } from "@/lib/i18n/messages/en";
import { getLanguage, getMessages } from "@/lib/i18n/server";

const tabs = ["overview", "people", "books", "words"] as const;
type Tab = (typeof tabs)[number];
type Props = { t: Messages["admin"]; messages: Messages; language: Language };

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: `${(await getMessages()).admin.title} · BookedIn` };
}

/** Where the admin looks after the whole app. */
export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;
  const [messages, language] = await Promise.all([getMessages(), getLanguage()]);
  const t = messages.admin;
  const open = tabs.find((tab) => tab === params.tab) ?? "overview";
  const search = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const page = Math.min(1000, Math.max(0, Math.trunc(Number(params.page)) || 0));
  const shared = { t, messages, language };

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6">
        <Link
          href="/profile"
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {messages.author.backToProfile}
        </Link>
        <h1 className="mt-4 font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        <nav
          aria-label={t.title}
          className="mt-6 grid grid-cols-2 border-b border-line sm:flex"
        >
          {tabs.map((tab) => (
            <Link
              key={tab}
              href={tab === "overview" ? "/admin" : `/admin?tab=${tab}`}
              aria-current={tab === open ? "page" : undefined}
              className="flex min-h-12 items-center justify-center border-b-2 border-transparent px-2 text-center text-sm font-medium text-muted aria-[current]:border-accent aria-[current]:text-accent sm:px-6 sm:text-base"
            >
              {t.tabs[tab]}
            </Link>
          ))}
        </nav>
        <div className="pt-8">
          {open === "overview" && <Overview {...shared} />}
          {open === "people" && (
            <People {...shared} search={search} page={page} />
          )}
          {open === "books" && <Books {...shared} />}
          {open === "words" && <Written {...shared} page={page} />}
        </div>
      </main>
    </PageTransition>
  );
}

const Failed = ({ messages }: { messages: Messages }) => (
  <p role="alert" className="text-danger">
    {messages.author.failed}
  </p>
);

const heading = "font-serif text-section font-medium";
const day = { day: "numeric", month: "long" } as const;

async function Overview({ t, messages, language }: Props) {
  const data = await getOverview();
  if (!data) return <Failed messages={messages} />;
  const number = new Intl.NumberFormat(localeOf(language));
  const facts = [
    "accounts",
    "guests",
    "readers",
    "games",
    "published",
    "private",
    "reviews",
    "comments",
  ] as const;
  const columns = ["visitors", "joined", "read"] as const;

  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        {facts.map((name) => (
          <div key={name} className="flex flex-col-reverse justify-end">
            <dt className="text-sm break-words text-muted">{t.facts[name]}</dt>
            <dd className="font-serif text-title font-medium">
              {number.format(data[name])}
            </dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="week" className="mt-12">
        <h2 id="week" className={heading}>
          {t.week}
        </h2>
        <table className="mt-4 w-full table-fixed text-left">
          <thead>
            <tr className="border-b border-line align-bottom text-sm break-words text-muted">
              <th scope="col" className="py-2 pr-2 font-medium">
                {t.day}
              </th>
              {columns.map((name) => (
                <th
                  key={name}
                  scope="col"
                  className="py-2 pl-2 text-right font-medium"
                >
                  {t.columns[name]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.days.map((one) => (
              <tr key={one.day} className="border-b border-line">
                <th scope="row" className="py-3 pr-2 font-normal">
                  {formatDate(new Date(one.day), language, {
                    ...day,
                    timeZone: "UTC",
                  })}
                </th>
                {[one.visitors, one.joined, one.readers].map((value, index) => (
                  <td key={index} className="py-3 pl-2 text-right tabular-nums">
                    {number.format(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section aria-labelledby="log" className="mt-12">
        <h2 id="log" className={heading}>
          {t.log}
        </h2>
        {data.log.length === 0 ? (
          <p className="mt-2 text-muted">{t.nothing}</p>
        ) : (
          <ul className="mt-2">
            {data.log.map(({ at, action, about }) => (
              <li key={at} className="border-b border-line py-3">
                <p className="break-words">
                  {fill(t.did[action], { about })}
                </p>
                <p className="text-sm text-muted">
                  {formatDate(new Date(at), language, {
                    ...day,
                    timeZone: "Asia/Kolkata",
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

const Tag = ({ children, bad }: { children: string; bad?: boolean }) => (
  <span
    className={`rounded-full border px-3 text-sm ${bad ? "border-danger text-danger" : "border-line text-muted"}`}
  >
    {children}
  </span>
);

async function People({
  t,
  messages,
  language,
  search,
  page,
}: Props & { search: string; page: number }) {
  const people = await getPeople(search, page);
  const on = (at: string) =>
    formatDate(new Date(at), language, { ...day, timeZone: "Asia/Kolkata" });
  return (
    <>
      <form action="/admin" className="flex items-end gap-3">
        <input type="hidden" name="tab" value="people" />
        <div className="min-w-0 flex-1 sm:max-w-96">
          <label htmlFor="q" className="text-sm font-medium">
            {t.search}
          </label>
          <input
            key={search}
            id="q"
            name="q"
            type="search"
            defaultValue={search}
            maxLength={100}
            className="mt-1 h-12 w-full rounded-control border border-muted bg-surface px-4"
          />
        </div>
        <Button variant="quiet">{t.find}</Button>
      </form>
      {!people ? (
        <div className="mt-8">
          <Failed messages={messages} />
        </div>
      ) : people.length === 0 ? (
        <p className="mt-8 text-muted">{t.noPeople}</p>
      ) : (
        <ul className="mt-4">
          {people.slice(0, perPage).map((person) => (
            <li key={person.id} className="border-b border-line py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="min-w-0 font-medium break-words">
                  {person.display_name || person.username}
                </p>
                {person.admin && <Tag>{t.admin}</Tag>}
                {person.guest && <Tag>{t.guest}</Tag>}
                {person.blocked && <Tag bad>{t.blocked}</Tag>}
              </div>
              <p className="text-sm break-words text-muted">
                {[person.display_name && person.username, person.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="mt-1 text-sm text-muted">
                {fill(t.since, { date: on(person.joined) })}
                {person.seen &&
                  ` · ${fill(t.seen, { date: on(person.seen) })}`}
              </p>
              <p className="text-sm text-muted">
                {fill(t.activity, { books: person.books, words: person.words })}
              </p>
              {!person.admin && (
                <PersonActions
                  id={person.id}
                  name={person.username}
                  blocked={person.blocked}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <Pages
        t={t}
        page={page}
        more={(people?.length ?? 0) > perPage}
        query={{ tab: "people", ...(search && { q: search }) }}
      />
    </>
  );
}

async function Books({ t, messages }: Props) {
  const [books, hidden, desk] = await Promise.all([
    getAllBooks(),
    getHiddenBooks(),
    getBookDesk(),
  ]);
  if (!desk) return <Failed messages={messages} />;
  const open = books.filter((book) => !book.addedBy);
  const list = (some: Book[]) => (
    <ul className="mt-2">
      {some.map((book) => {
        const count = desk.counts.get(book.slug);
        const published = desk.published.get(book.slug);
        return (
          <li key={book.slug} className="flex gap-4 border-b border-line py-4">
            <Link
              href={`/book/${book.slug}`}
              tabIndex={-1}
              aria-hidden
              className="w-14 shrink-0"
            >
              <Cover book={book} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  href={`/book/${book.slug}`}
                  className="font-serif font-medium break-words"
                >
                  {book.title}
                </Link>
                {hidden.has(book.slug) && <Tag>{t.hidden}</Tag>}
              </div>
              <p className="text-sm text-muted">{book.author}</p>
              {published && (
                <p className="text-sm text-muted">
                  {fill(t.addedBy, { name: published.by })}
                </p>
              )}
              <p className="mt-1 text-sm text-muted">
                {fill(t.counts, {
                  readers: count?.readers ?? 0,
                  likes: count?.likes ?? 0,
                  reviews: count?.reviews ?? 0,
                })}
              </p>
              <BookActions
                slug={book.slug}
                hidden={hidden.has(book.slug)}
                book={
                  published && {
                    slug: book.slug,
                    title: book.title,
                    credit: published.credit,
                    blurb: book.blurb,
                    genre: book.genres[0],
                  }
                }
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
  const [ours, theirs] = [
    open.filter((book) => book.classic),
    open.filter((book) => !book.classic),
  ];

  return (
    <>
      <Link href="/admin/new" prefetch className={buttonStyle("primary")}>
        {t.add}
      </Link>
      <p className="mt-4 max-w-[640px] text-sm text-pretty text-muted">
        {t.hideHint} {t.privateNote}
      </p>
      <section aria-labelledby="theirs" className="mt-8">
        <h2 id="theirs" className={heading}>
          {t.theirs}
        </h2>
        {theirs.length === 0 ? (
          <p className="mt-2 text-muted">{t.nothing}</p>
        ) : (
          list(theirs)
        )}
      </section>
      <section aria-labelledby="ours" className="mt-12">
        <h2 id="ours" className={heading}>
          {t.ours}
        </h2>
        {list(ours)}
      </section>
    </>
  );
}

async function Written({
  t,
  messages,
  language,
  page,
}: Props & { page: number }) {
  const [words, books] = await Promise.all([getWords(page), getAllBooks()]);
  if (!words) return <Failed messages={messages} />;
  const titles = new Map(books.map((book) => [book.slug, book.title]));
  return (
    <>
      {words.length === 0 && <p className="text-muted">{t.nothing}</p>}
      <ul>
        {words.slice(0, perPage).map((one) => (
          <li key={one.kind + one.id} className="border-b border-line py-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="min-w-0 font-medium break-words">{one.username}</p>
              <Tag>{t.kinds[one.kind]}</Tag>
              {one.rating && (
                <Rating
                  value={one.rating}
                  outOf={messages.author.outOf}
                  language={language}
                />
              )}
            </div>
            <p className="text-sm text-muted">
              {titles.get(one.book) ?? one.book} ·{" "}
              {formatDate(new Date(one.at), language, {
                ...day,
                timeZone: "Asia/Kolkata",
              })}
            </p>
            {one.words && (
              <p className="mt-2 font-serif break-words whitespace-pre-line">
                {one.words}
              </p>
            )}
            <RemoveWords kind={one.kind} id={one.id} writer={one.user_id} />
          </li>
        ))}
      </ul>
      <Pages
        t={t}
        page={page}
        more={words.length > perPage}
        query={{ tab: "words" }}
      />
    </>
  );
}

function Pages({
  t,
  page,
  more,
  query,
}: {
  t: Messages["admin"];
  page: number;
  more: boolean;
  query: { tab: Tab; q?: string };
}) {
  const to = (next: number) =>
    `/admin?${new URLSearchParams({ ...query, page: String(next) })}`;
  if (page === 0 && !more) return null;
  return (
    <div className="mt-6 flex justify-between gap-4">
      {page > 0 ? (
        <Link href={to(page - 1)} className={buttonStyle("quiet")}>
          {t.newer}
        </Link>
      ) : (
        <span />
      )}
      {more && (
        <Link href={to(page + 1)} className={buttonStyle("quiet")}>
          {t.older}
        </Link>
      )}
    </div>
  );
}
