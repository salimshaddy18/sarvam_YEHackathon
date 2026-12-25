import { endSession } from "@/app/login/actions";
import { Activity } from "@/components/profile/Activity";
import { getShelfBooks } from "@/components/profile/authors";
import { Friends } from "@/components/profile/Friends";
import { Button } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import { getLanguage, getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  const messages = await getMessages();
  const { auth, profile } = messages;
  const books = getShelfBooks(await getLanguage(), messages);

  return (
    <PageTransition>
      <main className="mx-auto max-w-[720px] px-6 pt-8 lg:pt-12">
        <h1 className="font-serif text-title font-medium break-words">
          {user.guest ? auth.guestName : user.username}
        </h1>
        <p className="text-muted">
          {user.role === "author" ? auth.author : auth.reader}
        </p>

        <Friends username={user.username} onDevice={user.id === null} />
        <Activity
          username={user.username}
          onDevice={user.id === null}
          books={books}
        />

        <section className="mt-8">
          <h2 className="font-serif text-section font-medium">
            {profile.games}
          </h2>
          <p className="mt-2 text-muted">{profile.noGames}</p>
        </section>

        <form action={endSession} className="mt-8">
          <Button variant="quiet">{auth.logOut}</Button>
        </form>
      </main>
    </PageTransition>
  );
}
