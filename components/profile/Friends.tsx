"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ReaderBook } from "@/components/card/ReaderBook";
import { newsEvent } from "@/components/battle/useNews";
import { db, missingTable, myId } from "@/components/reading/db";
import { useStored } from "@/components/reading/storage";
import { Button, buttonStyle } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Sheet } from "@/components/ui/Sheet";
import { titleOf, toCard, type Card } from "@/lib/card";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/languages";
import { Section } from "./Section";

type Visibility = "public" | "friends";
type Friend = {
  id: string;
  name: string;
  username: string;
  /** The cover they designed. Missing for the samples. */
  card?: Card;
  state: "friend" | "asked" | "asking";
};
type Social = { visibility: Visibility; friends: Friend[] };

const person =
  "username, display_name, genres, motto, emblem, frame, ink, card_made_at";

/** Made-up people, for the test account and until the tables exist. */
const samples = {
  visibility: "friends" as Visibility,
  friends: [
    { id: "s1", name: "Meera", username: "meera", state: "friend" },
    { id: "s2", name: "Kabir", username: "kabir", state: "asking" },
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
        `requester, addressee, status, from:profiles!friendships_requester_fkey(${person}), to:profiles!friendships_addressee_fkey(${person})`,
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
    from: Person;
    to: Person;
  };
  type Person = {
    username: string;
    display_name: string;
    ink: string;
    card_made_at: string | null;
  };
  return {
    visibility: settings.data?.visibility === "public" ? "public" : "friends",
    friends: (links.data as unknown as Link[]).map((link) => {
      const mine = link.requester === me;
      const them = mine ? link.to : link.from;
      return {
        id: mine ? link.addressee : link.requester,
        name: them.display_name,
        username: them.username,
        // The database starts everyone on green. Nobody has chosen that yet.
        card: toCard({
          ...them,
          ink: them.card_made_at ? them.ink : undefined,
        }),
        state:
          link.status === "accepted" ? "friend" : mine ? "asked" : "asking",
      };
    }),
  };
}

/** Friend requests, your friends as their own books, and who sees your profile. */
export function Friends({
  username,
  onDevice,
  children,
}: {
  username: string;
  onDevice: boolean;
  /** Shown between your friends and the settings. */
  children: ReactNode;
}) {
  const { messages } = useI18n();
  const t = messages.profile;
  const router = useRouter();
  // The friend whose card is open. Kept while the sheet closes.
  const [picked, setPicked] = useState<Friend | null>(null);
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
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

  // A request or an answer arrives while this is open.
  useEffect(() => {
    if (onDevice || !remote) return;
    const look = async () => {
      const now = await load();
      if (!now || now === "missing" || JSON.stringify(now) === JSON.stringify(remote)) return;
      setRemote(now);
      router.refresh();
    };
    window.addEventListener(newsEvent, look);
    return () => window.removeEventListener(newsEvent, look);
  }, [onDevice, remote, router]);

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
    setWorking(true);
    const me = await myId();
    if (!me || (await change(me)).error)
      setStatus({ message: t.friendsFailed, failed: true });
    await refresh();
    setWorking(false);
    // The number on the tab and the books from friends come from the server.
    router.refresh();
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

  const nameOf = ({ name, username }: Friend) => {
    const known = username?.startsWith("guest_")
      ? messages.auth.guestName
      : username;
    return local ? `${name} (${t.sample})` : name || known;
  };
  const cardOf = (friend: Friend) => friend.card ?? toCard(null);
  // When someone reads is private, so it stays out of their title.
  const book = (friend: Friend, name: string) => (
    <ReaderBook
      card={cardOf(friend)}
      title={titleOf({ ...cardOf(friend), moment: null }, messages.card)}
      name={name}
    />
  );
  const handle = ({ username }: Friend) =>
    username && !username.startsWith("guest_") && `@${username}`;
  const asking = social.friends.filter(({ state }) => state === "asking");
  const asked = social.friends.filter(({ state }) => state === "asked");
  const friends = social.friends.filter(({ state }) => state === "friend");

  return (
    <>
      {asking.length > 0 && (
        <Section id="requests" title={t.requests}>
          <ul className="grid gap-4">
            {asking.map((friend) => (
              <li
                key={friend.id}
                className="rise flex items-center gap-4 rounded-control border border-line bg-surface p-4"
              >
                <span aria-hidden className="w-16 shrink-0">
                  {book(friend, "")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">
                    {fill(t.wantsToBeFriends, { name: nameOf(friend) })}
                  </p>
                  <p className="text-sm break-words text-muted">
                    {handle(friend)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={working}
                      onClick={() => accept(friend.id)}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-accent px-4 text-sm font-medium text-accent disabled:opacity-60"
                    >
                      <Check aria-hidden size={20} strokeWidth={1.5} />
                      {t.accept}
                    </button>
                    <button
                      type="button"
                      disabled={working}
                      onClick={() => remove(friend.id)}
                      className="min-h-11 cursor-pointer px-4 text-sm font-medium text-muted disabled:opacity-60"
                    >
                      {t.decline}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="friends" title={t.friends}>
        {!local && (
          <form
            className="flex flex-wrap gap-2"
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
          className={`text-sm not-empty:mt-2 ${status.failed ? "text-danger" : "text-muted"}`}
        >
          {status.message}
        </p>
        {friends.length === 0 ? (
          <div className="mt-6">
            <EmptyState kind="lamp" text={t.noFriends} />
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {friends.map((friend) => (
              <li key={friend.id} className="rise min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setPicked(friend);
                    setOpen(true);
                  }}
                  className="group block w-full cursor-pointer text-left"
                >
                  <span
                    aria-hidden
                    className="block transition-transform duration-(--base) ease-glide group-hover:-translate-y-1"
                  >
                    {book(friend, "")}
                  </span>
                  <span className="mt-3 block font-medium break-words">
                    {nameOf(friend)}
                  </span>
                  <span className="block text-sm break-words text-muted">
                    {handle(friend)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {asked.length > 0 && (
          <div className="mt-8">
            <h3 className="font-medium">{t.asked}</h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {asked.map((friend) => (
                <li
                  key={friend.id}
                  className="flex min-h-14 items-center justify-between gap-4"
                >
                  <span className="min-w-0 break-words">{nameOf(friend)}</span>
                  <button
                    type="button"
                    disabled={working}
                    onClick={() => remove(friend.id)}
                    className="min-h-11 shrink-0 cursor-pointer text-sm font-medium text-muted hover:text-ink disabled:opacity-60"
                  >
                    {t.cancelRequest}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {children}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={picked ? nameOf(picked) : ""}
        closeLabel={messages.reader.closeSheet}
      >
        {picked && (
          <>
            <p className="break-words text-muted">{handle(picked)}</p>
            <div className="mx-auto mt-4 w-48">
              {book(picked, nameOf(picked))}
            </div>
            {cardOf(picked).motto && (
              <p className="mt-6 text-center font-serif text-book break-words italic">
                {cardOf(picked).motto}
              </p>
            )}
            {cardOf(picked).genres.length > 0 && (
              <>
                <h3 className="mt-6 font-medium">{t.favouriteShelves}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {cardOf(picked).genres.map((genre) => (
                    <li
                      key={genre}
                      className="rounded-control border border-line px-3 py-2 text-sm font-medium"
                    >
                      {messages.genres[genre]}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {/* Closed again the next time a card opens. */}
            <details
              key={String(open)}
              className="mt-8 border-t border-line pt-2"
            >
              <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-danger">
                {t.removeFriend}
              </summary>
              <p className="break-words">
                {fill(t.removeAsk, { name: nameOf(picked) })}
              </p>
              <div className="mt-4 grid gap-3">
                <Button type="button" onClick={() => setOpen(false)}>
                  {t.keepFriend}
                </Button>
                <button
                  type="button"
                  disabled={working}
                  onClick={() => {
                    remove(picked.id);
                    setOpen(false);
                  }}
                  className="min-h-12 cursor-pointer font-medium text-danger disabled:opacity-60"
                >
                  {t.removeFriend}
                </button>
              </div>
            </details>
          </>
        )}
      </Sheet>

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
