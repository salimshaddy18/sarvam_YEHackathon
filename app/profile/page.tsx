import Link from "next/link";
import { BookActivity } from "@/components/profile/BookActivity";
import { Friends } from "@/components/profile/Friends";
import { authors, sampleProfile } from "@/components/profile/sample-profile";
import { Section } from "@/components/profile/Section";

const row = "flex min-h-12 items-center text-accent";

export default function ProfilePage() {
  const { name, role, favouriteAuthors, games } = sampleProfile;

  return (
    <main className="rise mx-auto max-w-[640px] px-6 py-12">
      <nav aria-label="Sections" className="flex gap-6 font-medium text-accent">
        <Link href="/library" className="flex min-h-12 items-center">
          Library
        </Link>
        <Link href="/read" className="flex min-h-12 items-center">
          Reading Space
        </Link>
      </nav>
      <h1 className="mt-4 font-serif text-title font-medium">{name}</h1>
      <p className="text-muted">{role}</p>

      <Friends />

      <BookActivity />

      <Section title="Favourite authors">
        {authors
          .filter((author) => favouriteAuthors.includes(author.id))
          .map((author) => (
            <li key={author.id}>
              <Link href={`/author/${author.id}`} className={row}>
                {author.name}
              </Link>
            </li>
          ))}
      </Section>

      <Section title="Games played">
        {games.map((game) => (
          <li key={game.id} className="flex justify-between gap-4 py-4">
            <span>{game.name}</span>
            <span className="text-muted">{game.result}</span>
          </li>
        ))}
      </Section>
    </main>
  );
}
