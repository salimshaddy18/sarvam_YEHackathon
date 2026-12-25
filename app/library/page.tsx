import { redirect } from "next/navigation";
import { Suspense } from "react";
import { endSession } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { getUser } from "@/lib/session";

/** Placeholder until the Library is built. */
export default function LibraryPage() {
  return (
    <main className="mx-auto max-w-[640px] px-6 py-16 text-center">
      <p className="font-serif text-section font-medium text-accent">
        BookedIn
      </p>
      <Suspense>
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const user = await getUser();
  if (!user) redirect("/");

  return (
    <div className="rise">
      <h1 className="mt-6 font-serif text-title font-medium">
        Welcome, {user.username}
      </h1>
      <p className="mt-4 text-muted">
        The shelves are still empty. Books are coming here next.
      </p>
      <form action={endSession} className="mt-8">
        <Button variant="quiet">Log out</Button>
      </form>
    </div>
  );
}
