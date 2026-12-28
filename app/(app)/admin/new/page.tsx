import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublishForm } from "@/components/author/PublishForm";
import { PageTransition } from "@/components/ui/PageTransition";
import { requireAdmin } from "@/lib/admin";
import { getName } from "@/lib/card-store";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: `${(await getMessages()).admin.add} · BookedIn` };
}

/** The same form as for authors, with room for who wrote the book. */
export default async function AddBookPage() {
  await requireAdmin();
  const user = await requireUser();
  const { admin: t } = await getMessages();
  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6">
        <Link
          href="/admin?tab=books"
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
        >
          <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          {t.title}
        </Link>
        <h1 className="mt-4 font-serif text-title font-medium text-balance">
          {t.add}
        </h1>
        <PublishForm
          author={await getName(user)}
          username={user.username}
          forOthers
        />
      </main>
    </PageTransition>
  );
}
