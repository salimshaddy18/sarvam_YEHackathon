// How many people visited. Run: npm run visitors
// For more days, for example the last 30: npm run visitors 30
const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  TRANSLATION_SAVE_KEY: secret,
} = process.env;

function stop(why) {
  console.error(why);
  process.exit(1);
}
if (!url || !key || !secret)
  stop("Fill in .env.local first. TRANSLATION_SAVE_KEY is needed too.");

const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/visit_counts`, {
  method: "POST",
  headers: { apikey: key, "Content-Type": "application/json" },
  body: JSON.stringify({ p_key: secret, p_days: Number(process.argv[2]) || 7 }),
}).catch(() => stop("Could not reach the database. Check your internet."));
if (!response.ok) stop(`The database said no (${response.status}).`);
const counts = await response.json();
if (!counts) stop("TRANSLATION_SAVE_KEY in .env.local is not the right one.");

const { app, page } = counts.places;
const row = (name, people, views) =>
  console.log(
    `  ${name.padEnd(14)}${String(people).padStart(8)}${String(views).padStart(10)}`,
  );
for (const [title, place] of [
  ["The app", app],
  ["Product page", page],
]) {
  console.log(`\n${title}`);
  row("", "people", "views");
  row("Today", place.today, place.todayViews);
  row("Last 7 days", place.week, place.weekViews);
  row("Ever", place.ever, place.everViews);
}

console.log("\nDay by day (people)");
row("", "app", "page");
for (const { day, app, page } of counts.days) row(day, app, page);

const { guests, accounts } = counts.people;
console.log(
  `\nCame inside: ${guests + accounts} (${accounts} with an account, ${guests} as guests)`,
);
console.log(`Have read a book: ${counts.readers}\n`);
