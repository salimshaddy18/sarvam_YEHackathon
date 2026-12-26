import Link from "next/link";
import { ReaderBook } from "@/components/card/ReaderBook";
import { sampleReaders } from "@/lib/books/samples";
import { titleOf } from "@/lib/card";
import { getMessages } from "@/lib/i18n/server";
import { Section } from "./Section";

/** A few other readers, each as their own book. Only samples for now. */
export async function OtherReaders() {
  const { card: t, profile } = await getMessages();
  if (sampleReaders.length === 0) return null;
  return (
    <Section id="readers" title={profile.otherReaders}>
      <ul className="grid grid-cols-3 gap-x-6 gap-y-6 sm:grid-cols-5">
        {sampleReaders.map(({ id, name, card }) => (
          <li key={id} className="min-w-0">
            <Link href={`/reader/${id}`} prefetch className="block">
              <span aria-hidden className="block">
                {/* Too small for a name on the cover, so it stands below. */}
                <ReaderBook card={card} title={titleOf(card, t)} name="" />
              </span>
              <span className="mt-2 block text-sm font-medium break-words">
                {name}
              </span>
              <span className="block text-sm text-muted">{profile.sample}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
