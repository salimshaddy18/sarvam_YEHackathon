"use client";

import { BookOpen, MessagesSquare, Search } from "lucide-react";
import { useActionState } from "react";
import { host } from "@/app/(app)/battle/actions";
import { Button } from "@/components/ui/Button";
import { games } from "@/lib/battle/shared";
import { useI18n } from "@/lib/i18n/client";
import { ClothBook } from "./ClothBook";

const icons = { scribble: Search, topic: MessagesSquare, book: BookOpen };

/** Pick a game and open a room for it. */
export function HostForm() {
  const t = useI18n().messages.battle;
  const [state, action, pending] = useActionState(host, {});

  return (
    <form action={action} className="mt-8">
      <fieldset>
        <legend className="font-serif text-section font-medium">
          {t.hostTitle}
        </legend>
        <div className="mt-4 grid gap-2">
          {games.map((game, index) => {
            const Icon = icons[game];
            return (
              <label
                key={game}
                className="flex cursor-pointer items-center gap-4 rounded-control border border-line bg-surface p-4 transition-transform duration-(--fast) ease-glide active:scale-[0.98] has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name="game"
                  value={game}
                  defaultChecked={index === 0}
                  className="order-last size-4 shrink-0 accent-accent"
                />
                <ClothBook index={index} className="w-14">
                  <Icon aria-hidden size={24} strokeWidth={1.5} />
                </ClothBook>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-serif text-section font-medium">
                      {t.games[game].name}
                    </span>
                    {game !== "scribble" && (
                      <span className="text-sm text-muted">{t.soon}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {t.games[game].about}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Button disabled={pending} className="mt-6 w-full">
        {pending ? t.opening : t.create}
      </Button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
    </form>
  );
}
