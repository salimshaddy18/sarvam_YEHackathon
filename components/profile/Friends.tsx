"use client";

import { useCallback, useEffect, useState } from "react";
import { db, missingTable, myId } from "@/components/reading/db";
import { useStored } from "@/components/reading/storage";
import { buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Section } from "./Section";

type Visibility = "public" | "friends";
type Friend = {
  id: string;
  name: string;
  state: "friend" | "asked" | "asking";
};
type Social = { visibility: Visibility; friends: Friend[] };

/** Made-up people, for the test account and until the tables exist. */
const samples = {
  visibility: "friends" as Visibility,
  friends: [
    { id: "s1", name: "Meera", state: "friend" },
    { id: "s2", name: "Kabir", state: "asking" },
  ] as Friend[],
};

async function load(): Promise<Social | "missing" | null> {
  const supabase = db();
  const me = await myId();
  if (!supabase || !me) return null;
  const [links, settings] = await Promise.all([
    supabase
      .from("friendships")
      .select(
        "requester, addressee, status, from:profiles!friendships_requester_fkey(username), to:profiles!friendships_addressee_fkey(username)",
      )
      .order("created_at"),
    supabase.from("profile_settings").select("visibility").maybeSingle(),
  ]);
  const error = links.error ?? settings.error;
  if (error) return missingTable(error) ? "missing" : null;

  type Link = {
    requester: string;
    addressee: string;
    status: string;
    from: { username: string };
    to: { username: string };
  };
  return {
    visibility: settings.data?.visibility === "public" ? "public" : "friends",
    friends: (links.data as unknown as Link[]).map((link) => {
      const mine = link.requester === me;
      return {
        id: mine ? link.addressee : link.requester,
        name: (mine ? link.to : link.from).username,
        state:
          link.status === "accepted" ? "friend" : mine ? "asked" : "asking",
      };
    }),
  };
}

/** Who can see your profile, friend requests and your friends. */
export function Friends({
  username,
  onDevice,
}: {
  username: string;
  onDevice: boolean;
}) {
  const t = useI18n().messages.profile;
  const [stored, store] = useStored(`bookedin:social:${username}`, samples);
  const [remote, setRemote] = useState<Social | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState({ message: "", failed: false });
  const local = onDevice || missing || !db();
  const social = local ? stored : remote;

  const refresh = useCallback(async () => {
    const result = await load();
    if (result === "missing") return setMissing(true);
    if (!result) return setStatus({ message: t.friendsFailed, failed: true });
    setRemote(result);
  }, [t]);

  useEffect(() => {
    if (!onDevice)
      load().then((result) => {
        if (result === "missing") setMissing(true);
        else if (result) setRemote(result);
        else setStatus({ message: t.friendsFailed, failed: true });
      });
  }, [onDevice, t]);

  if (!social)
    return (
      <div aria-hidden={!status.message} className="py-8">
        {status.message ? (
          <p role="alert" className="text-danger">
            {status.message}
          </p>
        ) : (
          <div className="h-24 rounded-control bg-line" />
        )}
      </div>
    );

  /** Runs one change in Supabase, then shows what is really there. */
  const run = async (
    change: (me: string) => PromiseLike<{ error: unknown }>,
  ) => {
    setStatus({ message: "", failed: false });
    const me = await myId();
    if (!me || (await change(me)).error)
      setStatus({ message: t.friendsFailed, failed: true });
    await refresh();
  };

  const setVisibility = (visibility: Visibility) => {
    if (local) return store(() => ({ visibility }));
    setRemote((now) => now && { ...now, visibility });
    run((me) =>
      db()!.from("profile_settings").upsert({ user_id: me, visibility }),
    );
  };

  const accept = (id: string) => {
    if (local)
      return store((now) => ({
        friends: now.friends.map((friend) =>
          friend.id === id ? { ...friend, state: "friend" } : friend,
        ),
      }));
    run((me) =>
      db()!
        .from("friendships")
        .update({ status: "accepted" })
        .match({ requester: id, addressee: me }),
    );
  };

  /** Declines, cancels or ends a friendship. */
  const remove = (id: string) => {
    if (local)
      return store((now) => ({
        friends: now.friends.filter((friend) => friend.id !== id),
      }));
    run((me) =>
      db()!
        .from("friendships")
        .delete()
        .or(
          `and(requester.eq.${me},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${me})`,
        ),
    );
  };

  const ask = async () => {
    const wanted = name.trim();
    const fail = (message: string) => setStatus({ message, failed: true });
    if (!/^[A-Za-z0-9_]{3,20}$/.test(wanted)) return fail(t.noSuchUser);
    const supabase = db()!;
    const me = await myId();
    const { data } = await supabase
      .from("profiles")
      .select("id")
      // "_" means "any letter" to ilike, so escape it.
      .ilike("username", wanted.replaceAll("_", "\\_"))
      .maybeSingle();
    if (!me || !data || data.id === me) return fail(t.noSuchUser);
    const { error } = await supabase
      .from("friendships")
      .insert({ addressee: data.id });
    if (error)
      return fail(error.code === "23505" ? t.already : t.friendsFailed);
    setName("");
    setStatus({ message: t.requestSent, failed: false });
    await refresh();
  };

  const shown = (friend: Friend) =>
    local ? `${friend.name} (${t.sample})` : friend.name;

  return (
    <>
      <Section id="friends" title={t.friends}>
        {!local && (
          <form
            className="mb-2 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              ask();
            }}
          >
            <input
              aria-label={t.friendName}
              placeholder={t.friendName}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoCapitalize="none"
              spellCheck={false}
              className="h-12 min-w-0 flex-1 basis-60 rounded-control border border-muted bg-surface px-4"
            />
            <button className={buttonStyle("quiet")}>{t.sendRequest}</button>
          </form>
        )}
        <p
          role="status"
          className={`text-sm not-empty:mb-4 ${status.failed ? "text-danger" : "text-muted"}`}
        >
          {status.message}
        </p>
        {social.friends.length === 0 ? (
          <EmptyState kind="lamp" text={t.noFriends} />
        ) : (
          <ul className="-mt-4 divide-y divide-line">
            {social.friends.map((friend) => (
              <li
                key={friend.id}
                className="rise flex flex-wrap items-center gap-2 py-4"
              >
                <p className="mr-auto break-words">
                  {friend.state === "asking"
                    ? fill(t.wantsToBeFriends, { name: shown(friend) })
                    : shown(friend)}
                </p>
                {friend.state === "asking" && (
                  <button
                    type="button"
                    onClick={() => accept(friend.id)}
                    className={buttonStyle("quiet")}
                  >
                    {t.accept}
                  </button>
                )}
                {friend.state === "asked" && (
                  <span className="text-muted">{t.waiting}</span>
                )}
                <button
                  type="button"
                  onClick={() => remove(friend.id)}
                  className="min-h-12 cursor-pointer px-2 text-sm font-medium text-danger"
                >
                  {friend.state === "asking" ? t.decline : t.remove}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="visibility" title={t.visibility}>
        <fieldset aria-labelledby="visibility">
          <div className="grid grid-cols-2 gap-2">
            {(["friends", "public"] as const).map((value) => (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line px-4 has-checked:border-accent"
              >
                <input
                  type="radio"
                  name="visibility"
                  checked={social.visibility === value}
                  onChange={() => setVisibility(value)}
                  className="size-4 accent-accent"
                />
                {value === "friends" ? t.friendsOnly : t.public}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>
    </>
  );
}
