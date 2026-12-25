import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { authors } from "@/components/profile/sample-profile";
import { Section } from "@/components/profile/Section";

export function generateStaticParams() {
  return authors.map(({ id }) => ({ authorId: id }));
}

export default function AuthorPage({
  params,
}: PageProps<"/author/[authorId]">) {
  return (
    <main className="mx-auto max-w-[640px] px-6 py-12">
      <Link
        href="/profile"
        className="flex min-h-12 items-center font-medium text-accent"
      >
        Profile
      </Link>
      <Suspense>
        <Author params={params} />
      </Suspense>
    </main>
  );
}

/** Classic authors have no account here, so their page is information only. */
async function Author({
  params,
}: Pick<PageProps<"/author/[authorId]">, "params">) {
  const { authorId } = await params;
  const author = authors.find(({ id }) => id === authorId);
  if (!author) notFound();

  return (
    <div className="rise">
      <h1 className="mt-4 font-serif text-title font-medium">{author.name}</h1>
      <p className="mt-4 text-muted">{author.about}</p>

      <Section title="Books">
        {author.books.map((book) => (
          <li key={book.id}>
            <Link
              href={`/read/${book.id}`}
              className="flex min-h-12 items-center text-accent"
            >
              {book.title}
            </Link>
          </li>
        ))}
      </Section>

      <Section title="Reviews">
        {author.reviews.map((review) => (
          <li key={review.id} className="py-4">
            <p className="text-sm font-medium">
              {review.name} on {review.book}
            </p>
            <p>{review.text}</p>
          </li>
        ))}
      </Section>
    </div>
  );
}
