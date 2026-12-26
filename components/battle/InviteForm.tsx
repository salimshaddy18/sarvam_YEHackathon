"use client";

import { useActionState } from "react";
import { joinAsGuest, rememberInvite } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { CodeTiles } from "./CodeTiles";

/** For a friend who is not logged in: play now, or log in first. */
export function InviteForm({ code }: { code: string }) {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(joinAsGuest, {});
  return (
    <div className="mt-8 text-center">
      <CodeTiles code={code} />
      <form action={action} className="mt-8">
        <input type="hidden" name="code" value={code} />
        <Button disabled={pending} className="w-full">
          {pending ? t.joining : t.joinAsGuest}
        </Button>
        {state.error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {t.errors[state.error]}
          </p>
        )}
      </form>
      <form action={rememberInvite} className="mt-4">
        <input type="hidden" name="code" value={code} />
        <Button variant="quiet" className="w-full">
          {t.logInFirst}
        </Button>
        <p className="mt-2 text-sm text-muted">{t.logInHint}</p>
      </form>
    </div>
  );
}
