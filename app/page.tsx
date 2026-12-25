import { AuthPanel } from "@/components/landing/AuthPanel";

const contents = [
  { name: "Library", text: "Find your next book" },
  { name: "Reading Space", text: "Read, highlight and comment on a line" },
  { name: "Battle", text: "Play book games, scored by AI" },
  { name: "Profile", text: "Your books, reviews and friends" },
];

/** The left side is laid out like a book's title page. */
export default function LandingPage() {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[3fr_2fr] lg:grid-rows-[1fr_auto_auto_1fr]">
      <div
        aria-hidden
        className="paper page hidden p-8 lg:col-start-1 lg:row-span-full lg:block"
      >
        <div className="h-full border-[3px] border-double border-muted opacity-50" />
      </div>

      <header className="rise px-6 pt-12 text-center lg:col-start-1 lg:row-start-2 lg:px-24 lg:pt-16">
        <p className="font-serif text-section font-medium text-accent">
          BookedIn
        </p>
        <h1 className="mx-auto mt-6 max-w-[12em] font-serif text-title font-medium text-balance lg:text-display">
          Good books are better with company.
        </h1>
        <p className="mx-auto mt-6 max-w-[30em] text-pretty text-muted">
          BookedIn is a place to read with friends. Pick a book, leave comments
          on the lines you love, and play quick games to see who remembers the
          most.
        </p>
      </header>

      <main className="mt-12 border-y border-line bg-surface lg:col-start-2 lg:row-span-full lg:mt-0 lg:border-y-0 lg:border-l">
        <div className="mx-auto max-w-[448px] px-6 py-12 lg:py-16">
          <AuthPanel />
        </div>
      </main>

      <section
        aria-labelledby="contents"
        className="rise px-6 py-12 lg:col-start-1 lg:row-start-3 lg:px-24 lg:pb-16"
      >
        <div
          aria-hidden
          className="mx-auto w-16 border-t-[3px] border-double border-muted"
        />
        <h2
          id="contents"
          className="mt-6 text-center font-serif text-section font-medium"
        >
          Contents
        </h2>
        <dl className="mx-auto mt-6 grid max-w-[560px] gap-4">
          {contents.map((item) => (
            <div key={item.name} className="sm:flex sm:items-baseline sm:gap-2">
              <dt className="font-serif text-book font-medium">{item.name}</dt>
              <div
                aria-hidden
                className="hidden flex-1 border-b-2 border-dotted border-muted opacity-50 sm:block"
              />
              <dd className="text-muted">{item.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
