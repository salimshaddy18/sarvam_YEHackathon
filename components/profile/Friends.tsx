"use client";

import { Button } from "@/components/ui/Button";
import { useStored } from "@/components/reading/storage";
import { sampleProfile } from "./sample-profile";

type Social = {
  visibility: "public" | "friends";
  accepted: string[];
  declined: string[];
};

const empty: Social = { visibility: "friends", accepted: [], declined: [] };

const choices = [
  { value: "friends", label: "Friends only" },
  { value: "public", label: "Public" },
] as const;

/** Who can see the profile, friend requests and the friends list. */
export function Friends() {
  const [social, save] = useStored("bookedin:social", empty);
  if (!social)
    return (
      <div
        role="status"
        aria-label="Loading your friends"
        className="mt-8 h-24 rounded-control bg-line"
      />
    );

  const { requests, friends } = sampleProfile;
  const waiting = requests.filter(
    ({ id }) => !social.accepted.includes(id) && !social.declined.includes(id),
  );
  const everyone = [
    ...friends,
    ...requests
      .filter(({ id }) => social.accepted.includes(id))
      .map((request) => ({ ...request, status: "New friend" })),
  ];

  return (
    <>
      <fieldset className="mt-8">
        <legend className="text-sm font-medium">Who can see your profile</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {choices.map(({ value, label }) => (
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
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="mt-8">
        <h2 className="font-serif text-section font-medium">Friends</h2>
        <ul className="mt-2 divide-y divide-line">
          {waiting.map(({ id, name }) => (
            <li key={id} className="flex flex-wrap items-center gap-2 py-4">
              <p className="mr-auto">{name} wants to be friends</p>
              <Button
                variant="quiet"
                onClick={() =>
                  save((now) => ({ accepted: [...now.accepted, id] }))
                }
              >
                Accept
              </Button>
              <Button
                variant="quiet"
                onClick={() =>
                  save((now) => ({ declined: [...now.declined, id] }))
                }
              >
                Decline
              </Button>
            </li>
          ))}
          {everyone.map(({ id, name, status }) => (
            <li key={id} className="flex justify-between gap-4 py-4">
              <span>{name}</span>
              <span className="text-muted">{status}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
