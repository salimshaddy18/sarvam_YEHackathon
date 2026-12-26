import { endSession } from "@/app/login/actions";
import { Record } from "@/components/battle/Record";
import { CardSection } from "@/components/card/CardSection";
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
  const onDevice = user.id === null;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <CardSection user={user} />

        <div className="mt-8 grid gap-x-16 border-t border-line lg:grid-cols-2">
          <div className="min-w-0">
            <Activity
              username={user.username}
              onDevice={onDevice}
              books={books}
            />
          </div>
          <div className="min-w-0">
            <Friends username={user.username} onDevice={onDevice} />
            <section className="mt-8">
              <h2 className="font-serif text-section font-medium">
                {profile.games}
              </h2>
              <Record user={user} />
            </section>
          </div>
        </div>

        <form action={endSession} className="mt-12 text-center">
          <Button variant="quiet">{auth.logOut}</Button>
        </form>
      </main>
    </PageTransition>
  );
}
