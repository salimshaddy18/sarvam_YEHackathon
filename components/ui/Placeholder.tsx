/**
 * Grey shapes where the page will be, for a page that is still on its way. They
 * wait a moment before they show, so a quick page does not flicker.
 */
export function Placeholder() {
  return (
    <div aria-hidden className="late mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
      <div className="mx-auto h-9 w-48 rounded-control bg-line" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((n) => (
          <div
            key={n}
            className="flex items-center gap-4 rounded-control border border-line p-4"
          >
            <div className="h-24 w-16 shrink-0 rounded-[4px] bg-line" />
            <div className="grid flex-1 gap-3">
              <div className="h-5 w-3/4 rounded-[4px] bg-line" />
              <div className="h-4 w-1/2 rounded-[4px] bg-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
