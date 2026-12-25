"use client";

import { useStored } from "@/components/reading/storage";
import { buttonStyle } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";

type Social = {
  visibility: "public" | "friends";
  accepted: boolean | null;
};

const empty: Social = { visibility: "friends", accepted: null };

/**
 * Who can see the profile, and friends. The people are made up until Supabase
 * has a friendships table, and are labelled as samples.
 */
export function Friends({ username }: { username: string }) {
  const t = useI18n().messages.profile;
  const [social, save] = useStored(`bookedin:social:${username}`, empty);
  if (!social)
    return <div aria-hidden className="mt-8 h-24 rounded-control bg-line" />;

  const sample = (name: string) => `${name} (${t.sample})`;
  const friends = [
    { name: sample("Meera"), status: t.readingNow },
    { name: sample("Arjun"), status: t.offline },
    ...(social.accepted
      ? [{ name: sample("Kabir"), status: t.newFriend }]
      : []),
  ];

  return (
    <>
      <fieldset className="mt-8">
        <legend className="text-sm font-medium">{t.visibility}</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {(["friends", "public"] as const).map((value) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line px-4 has-checked:border-accent"
            >
              <input
                type="radio"
                name="visibility"
                checked={social.visibility === value}
                onChange={() => save(() => ({ visibility: value }))}
                className="size-4 accent-accent"
              />
              {value === "friends" ? t.friendsOnly : t.public}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="mt-8">
        <h2 className="font-serif text-section font-medium">{t.friends}</h2>
        <ul className="mt-2 divide-y divide-line">
          {social.accepted === null && (
            <li className="flex flex-wrap items-center gap-2 py-4">
              <p className="mr-auto">
                {fill(t.wantsToBeFriends, { name: sample("Kabir") })}
              </p>
              {[true, false].map((accept) => (
                <button
                  key={String(accept)}
                  type="button"
                  onClick={() => save(() => ({ accepted: accept }))}
                  className={buttonStyle("quiet")}
                >
                  {accept ? t.accept : t.decline}
                </button>
              ))}
            </li>
          )}
          {friends.map(({ name, status }) => (
            <li key={name} className="flex justify-between gap-4 py-4">
              <span>{name}</span>
              <span className="text-muted">{status}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
