import { cookies } from "next/headers";
import Link from "next/link";
import { Notices } from "@/components/battle/Notices";
import { StreakMoment } from "@/components/habit/StreakMoment";
import { Help } from "@/components/help/Help";
import { Dock } from "@/components/ui/Dock";
import { LampSwitch } from "@/components/ui/LampSwitch";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { requireMe, testName } from "@/lib/session";
import { themeCookie } from "@/lib/theme";

/** Every screen behind login: a small header, the page, and the dock. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireMe();
  const theme = (await cookies()).get(themeCookie)?.value;
  return (
    <>
      <header
        style={{ viewTransitionName: "header" }}
        className="relative z-20 mx-auto flex max-w-[1120px] items-center justify-between px-6 pt-4"
      >
        <Link
          href="/library"
          className="py-2 font-serif text-section font-medium text-accent"
        >
          BookedIn
        </Link>
        <LampSwitch theme={theme === "dark" ? "dark" : "light"} />
        <LanguagePicker />
      </header>
      <div className="mx-auto max-w-[1120px] pb-44 sm:pb-32">{children}</div>
      {user.id && <StreakMoment user={user.id} />}
      {user.id && <Notices user={user.id} />}
      <Dock />
      <Help reader={user.id ?? testName} />
    </>
  );
}
