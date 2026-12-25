import { endSession } from "@/app/login/actions";
import { CardSection } from "@/components/card/CardSection";
import { Button } from "@/components/ui/Button";
import { PageTransition } from "@/components/ui/PageTransition";
import { getMessages } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  const { auth } = await getMessages();
  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <CardSection user={user} />
        <form action={endSession} className="mt-12 text-center">
          <Button variant="quiet">{auth.logOut}</Button>
        </form>
      </main>
    </PageTransition>
  );
}
