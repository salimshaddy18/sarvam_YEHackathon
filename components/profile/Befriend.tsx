"use client";

import { UserPlus } from "lucide-react";
import { useActionState } from "react";
import { befriend } from "@/app/(app)/reader/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

const befriendSteadily = steady(befriend, () => false);

/** On someone's profile: ask to be friends, or answer when they asked. */
export function Befriend({ id, asking }: { id: string; asking: boolean }) {
  const { profile: t, friendLink } = useI18n().messages;
  const [done, act, pending] = useActionState<boolean | null>(
    () => befriendSteadily(id),
    null,
  );
  return (
    <form action={act}>
      <Button disabled={pending} className="gap-2">
        <UserPlus aria-hidden size={20} strokeWidth={1.5} />
        {asking ? friendLink.accept : t.addFriend}
      </Button>
      {done === false && !pending && (
        <p role="alert" className="mt-4 text-danger">
          {t.friendsFailed}
        </p>
      )}
    </form>
  );
}
