import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Explain } from "@/components/reading/relay/Explain";
import { Quiz } from "@/components/reading/relay/Quiz";
import type { Clip, Point, Question } from "@/components/reading/relay/shared";
import { inLanguage } from "@/components/reading/relay/translate";
import { RelaySteps } from "@/components/reading/relay/RelaySteps";
import { Waiting } from "@/components/reading/relay/Waiting";
import { Cover } from "@/components/library/Cover";
import { buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getAllBooks } from "@/lib/books/library";
import { fill } from "@/lib/i18n/languages";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireMe, requireUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { endRelay } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).relay.title} · BookedIn` };
}

export default async function RelayPage({
  params,
}: PageProps<"/read/relay/[id]">) {
  const { id: me } = await requireMe();
  const { id } = await params;
  const supabase = me ? await getSupabase() : null;
  if (!me || !supabase) notFound();

  const [{ data }, language, messages, books, turns] = await Promise.all([
    supabase
      .from("relays")
      .select(
        "*, from:profiles!relays_creator_fkey(username), to:profiles!relays_partner_fkey(username)",
      )
      .eq("id", id)
      .maybeSingle(),
    getLanguage(),
    getMessages(),
    getAllBooks(),
    supabase
      .from("relay_turns")
      .select("*")
      .eq("relay_id", id)
      .order("created_at", { ascending: false })
      .limit(1),
    requireUser(),
  ]);
  if (!data) notFound();
  const relay = data as unknown as typeof data & {
    from: { username: string };
    to: { username: string };
  };

  const t = messages.relay;
  const turn = turns.data?.[0];
  const book = books.find(({ slug }) => slug === relay.book);
  const title = book?.title ?? relay.book;
  const solo = relay.creator === relay.partner;
  const other = (relay.creator === me ? relay.to : relay.from).username;
  const listener =
    relay.teacher === relay.creator ? relay.partner : relay.creator;
  const teaching = relay.stage === "explain" && relay.teacher === me;
  const listening = relay.stage === "answer" && listener === me;

  let questions: Question[] = [];
  if (listening) {
    const quiz = await supabase.rpc("relay_quiz", { p_relay: id });
    questions = await Promise.all(
      ((quiz.data ?? []) as Question[]).map(async ({ question, options }) => ({
        question: await inLanguage(question, language),
        options: await Promise.all(
          options.map((option) => inLanguage(option, language)),
        ),
      })),
    );
  }
  // Only the teacher sees these: they would give the quiz away.
  const points =
    turn && turn.teacher === me && !listening
      ? await Promise.all(
          (turn.points as Point[]).map(async ({ point, covered }) => ({
            point: await inLanguage(point, language),
            covered,
          })),
        )
      : [];

  return (
    <PageTransition>
      <main className="mx-auto max-w-[720px] px-6 pt-8 pb-12 lg:pt-12">
        <Link
          href="/read"
          className="inline-flex min-h-11 items-center text-sm font-medium text-accent"
        >
          {t.back}
        </Link>
        <div className="mt-4 flex items-center gap-4">
          {book && (
            <div className="w-20 shrink-0">
              <Cover book={book} />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-serif text-section font-medium text-balance wrap-break-word sm:text-title">
              {title}
            </h1>
            <p className="text-muted">
              {solo
                ? t.practice
                : fill(t.withName, { name: other })}
              {" · "}
              {fill(t.chapterOf, {
                n: relay.chapter + 1,
                total: relay.chapters,
              })}
            </p>
          </div>
        </div>
        {relay.stage !== "done" && (
          <div className="mt-8">
            <RelaySteps
              current={relay.stage === "answer" ? 1 : 0}
              quizMine={listening}
              solo={solo}
            />
          </div>
        )}

        {relay.stage === "done" && <p className="mt-6">{t.passDone}</p>}

        {teaching && (
          <section className="mt-6">
            <h2 className="font-serif text-section font-medium">
              {t.teachTitle}
            </h2>
            <p className="mt-2 text-muted">
              {turn && turn.chapter === relay.chapter && turn.passed === false
                ? t.explainAgain
                : t.teachHelp}
            </p>
            <Link
              href={`/read/${relay.book}?relay=${id}`}
              className={`mt-4 ${buttonStyle("quiet")}`}
            >
              {t.readChapter}
            </Link>
            <Explain
              key={relay.updated_at}
              relayId={id}
              chapter={relay.chapter}
              sampleOf={solo ? relay.book : undefined}
            />
          </section>
        )}

        {listening && turn && (
          <Quiz
            key={turn.id}
            relayId={id}
            teacher={turn.teacher}
            name={other}
            solo={solo}
            clips={turn.clips as Clip[]}
            transcript={turn.transcript}
            questions={questions}
          />
        )}

        {relay.stage !== "done" && !teaching && !listening && (
          <>
            <p role="status" className="mt-6">
              {fill(t.waiting, { name: other })}
            </p>
            <Waiting />
          </>
        )}

        {points.length > 0 && (
          <section className="mt-8">
            <h2 className="font-serif text-section font-medium">{t.points}</h2>
            <ul className="mt-2 divide-y divide-line">
              {points.map(({ point, covered }) => (
                <li key={point} className="py-2">
                  <p
                    className={`text-sm font-medium ${covered ? "text-accent" : "text-danger"}`}
                  >
                    {covered ? t.covered : t.missed}
                  </p>
                  <p>{point}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12 text-center">
          <ConfirmButton
            label={t.remove}
            text={solo ? t.removeAskAlone : fill(t.removeAsk, { name: other })}
            keep={t.keep}
            onYes={endRelay.bind(null, id)}
          />
        </div>
      </main>
    </PageTransition>
  );
}
