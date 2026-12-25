import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Reader, ReaderPlaceholder } from "@/components/reading/Reader";
import { sampleBook } from "@/components/reading/sample-book";

export function generateStaticParams() {
  return [{ bookId: sampleBook.id }];
}

export default function ReadPage({ params }: PageProps<"/read/[bookId]">) {
  return (
    <Suspense fallback={<ReaderPlaceholder />}>
      <OpenBook params={params} />
    </Suspense>
  );
}

async function OpenBook({
  params,
}: Pick<PageProps<"/read/[bookId]">, "params">) {
  const { bookId } = await params;
  if (bookId !== sampleBook.id) notFound();
  return <Reader book={sampleBook} />;
}
