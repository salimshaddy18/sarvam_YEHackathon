import { endSession } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { getMessages } from "@/lib/i18n/server";

export default async function ProfilePage() {
  const { auth, soon } = await getMessages();
  return (
    <ComingSoon title={soon.profileTitle} text={soon.profileText}>
      <form action={endSession} className="mt-8">
        <Button variant="quiet">{auth.logOut}</Button>
      </form>
    </ComingSoon>
  );
}
