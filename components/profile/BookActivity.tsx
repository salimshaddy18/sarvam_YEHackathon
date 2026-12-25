"use client";

import Link from "next/link";
import { sampleBook } from "@/components/reading/sample-book";
import { useReading } from "@/components/reading/storage";
import { Section } from "./Section";

/** The books you liked and the reviews you gave. */
export function BookActivity() {
  const [reading] = useReading(sampleBook.id);
  if (!reading)
    return (
      <div
        role="status"
        aria-label="Loading your books"
        className="mt-8 h-24 rounded-control bg-line"
      />
    );

  return (
    <>
      <Section title="Liked books">
        {reading.liked ? (
          <li>
            <Link
              href={`/read/${sampleBook.id}`}
              className="flex min-h-12 items-center text-accent"
            >
              {sampleBook.title}
            </Link>
          </li>
        ) : (
          <li className="py-4 text-muted">Books you like will appear here.</li>
        )}
      </Section>
      <Section title="Your reviews">
        {reading.review ? (
          <li className="py-4">
            <p className="text-sm font-medium">
              {sampleBook.title}, {reading.review.rating} out of 5
            </p>
            <p className="break-words">{reading.review.text}</p>
          </li>
        ) : (
          <li className="py-4 text-muted">You have not reviewed a book yet.</li>
        )}
      </Section>
    </>
  );
}
