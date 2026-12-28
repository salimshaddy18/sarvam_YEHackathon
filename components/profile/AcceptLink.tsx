"use client";

import { useActionState } from "react";
import { acceptLink } from "@/app/(join)/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

const acceptSteadily = steady(acceptLink, () => false);

export function AcceptLink({ code }: { code: string }) {
  const { friendLink: t, profile } = useI18n().messages;
  const [done, accept, pending] = useActionState<boolean | null>(
    () => acceptSteadily(code),
    null,
  );
  return (
    <form action={accept}>
      <Button disabled={pending} className="w-full">
        {t.accept}
      </Button>
      {done === false && !pending && (
        <p role="alert" className="mt-4 text-danger">
          {profile.friendsFailed}
        </p>
      )}
    </form>
  );
}
