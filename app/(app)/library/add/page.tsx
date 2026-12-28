import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { endSession } from "@/app/login/actions";
import { AddBook } from "@/components/library/AddBook";
import { buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMessages } from "@/lib/i18n/server";
import { canPublish, requireUser } from "@/lib/session";

// Finding an author and writing about them can take a few seconds.
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).addBook.title} · BookedIn` };
}

/** Brings a book of your own. Only you and the friends you pick can see it. */
export default async function AddBookPage() {
  const user = await requireUser();
  const { auth, addBook: t, book } = await getMessages();
  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6">
        <Link
          href="/library"
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {book.back}
        </Link>
        <h1 className="mt-4 font-serif text-title font-medium text-balance">
          {t.title}
        </h1>
        {canPublish(user) ? (
          <AddBook />
        ) : (
          <div className="mt-4 max-w-[560px]">
            <p className="font-serif text-book text-pretty">{t.needAccount}</p>
            <ConfirmButton
              label={auth.logOut}
              text={auth.guestLeave}
              keep={auth.guestStay}
              onYes={endSession}
              className={`mt-6 ${buttonStyle("primary")}`}
            />
          </div>
        )}
      </main>
    </PageTransition>
  );
}
