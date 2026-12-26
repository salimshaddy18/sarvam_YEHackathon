import { endSession } from "@/app/login/actions";
import { YourBooks } from "@/components/author/YourBooks";
import { Record } from "@/components/battle/Record";
import { CardSection } from "@/components/card/CardSection";
import { Activity } from "@/components/profile/Activity";
import { getShelfBooks } from "@/components/profile/authors";
import { Friends } from "@/components/profile/Friends";
import { OtherReaders } from "@/components/profile/OtherReaders";
import { Section } from "@/components/profile/Section";
import { Button } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  const messages = await getMessages();
  const { auth, profile } = messages;
  const books = await getShelfBooks();
  const onDevice = user.id === null;

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <CardSection user={user} />

        <YourBooks user={user} />
        <Activity username={user.username} onDevice={onDevice} books={books} />
        <Section id="games" title={profile.games}>
          <Record user={user} />
        </Section>
        <OtherReaders />
        <Friends username={user.username} onDevice={onDevice} />

        <form
          action={endSession}
          className="border-t border-line pt-8 md:pl-[364px]"
        >
          <Button variant="quiet">{auth.logOut}</Button>
        </form>
      </main>
    </PageTransition>
  );
}
