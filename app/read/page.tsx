import Link from "next/link";
import { MyBooks } from "@/components/reading/MyBooks";
import { sampleBook } from "@/components/reading/sample-book";

export default function ReadingSpacePage() {
  return (
    <main className="rise mx-auto max-w-[640px] px-6 py-12">
      <nav aria-label="Sections" className="flex gap-6 font-medium text-accent">
        <Link href="/library" className="flex min-h-12 items-center">
          Library
        </Link>
        <Link href="/profile" className="flex min-h-12 items-center">
          Profile
        </Link>
      </nav>
      <h1 className="mt-4 font-serif text-title font-medium">Reading Space</h1>
      <MyBooks book={sampleBook} />
    </main>
  );
}
