import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { endSession } from "@/app/login/actions";
import { YourBooks } from "@/components/author/YourBooks";
import { Achievements, Scores } from "@/components/battle/Record";
import { CardSection, ReadingRows } from "@/components/card/CardSection";
import { RewardRow } from "@/components/habit/RewardRow";
import { MonthPage } from "@/components/habit/MonthPage";
import { AddedBooks } from "@/components/library/AddedBooks";
import { Activity } from "@/components/profile/Activity";
import { getShelfBooks } from "@/components/profile/authors";
import { Friends } from "@/components/profile/Friends";
import { FromFriends } from "@/components/profile/FromFriends";
import { OtherReaders } from "@/components/profile/OtherReaders";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import { Section } from "@/components/profile/Section";
import { ThemePicker } from "@/components/profile/ThemePicker";
import { Button, buttonStyle } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PageTransition } from "@/components/ui/PageTransition";
import { isAdmin } from "@/lib/admin";
import { countRequests, getReceived } from "@/lib/books/sharing";
import {
  getFriendScores,
  getMyAwards,
  getMyBattles,
  getMyHistory,
} from "@/lib/battle/rooms";
import { getCard } from "@/lib/card-store";
import { today } from "@/lib/habit";
import { getReadingDays } from "@/lib/habit-store";
import { getMessages } from "@/lib/i18n/server";
import { getProgress } from "@/lib/progress";
import { requireMe, requireUser } from "@/lib/session";
import { paletteCookie, paletteOf } from "@/lib/theme";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getMessages()).dock.profile} · BookedIn` };
}

export default async function ProfilePage() {
  const me = await requireMe();
  const [user, messages, books, days, progress, requests, admin] = await Promise.all([
    requireUser(),
    getMessages(),
    getShelfBooks(),
    getReadingDays(me),
    getProgress(me),
    countRequests(me),
    isAdmin(),
    // The parts below ask for these too, and get the same answer.
    getCard(me),
    getReceived(me),
    ...(me.id ? [getMyBattles(), getMyAwards(), getMyHistory(), getFriendScores()] : []),
  ]);
  const { auth, profile } = messages;
  const onDevice = user.id === null;
  const palette = paletteOf((await cookies()).get(paletteCookie)?.value);

  return (
    <PageTransition>
      <main className="mx-auto max-w-[960px] px-6 pt-8 lg:pt-12">
        <ProfileTabs
          requests={requests}
          you={
            <>
              <CardSection user={user} progress={progress} />
              <form
                action={endSession}
                className="flex flex-wrap items-center gap-3 border-t border-line pt-8 md:pl-[364px]"
              >
                {user.guest && (
                  <p className="w-full text-pretty text-muted">
                    {messages.account.keepText}
                  </p>
                )}
                {admin && (
                  <Link
                    href="/admin"
                    prefetch
                    className={buttonStyle("quiet")}
                  >
                    {messages.admin.open}
                  </Link>
                )}
                {user.id && (
                  <Link
                    href="/profile/account"
                    prefetch
                    className={buttonStyle("quiet")}
                  >
                    {user.guest ? messages.account.keep : messages.account.title}
                  </Link>
                )}
                {user.guest ? (
                  <ConfirmButton
                    label={auth.logOut}
                    text={auth.guestLeave}
                    keep={auth.guestStay}
                    onYes={endSession}
                    className={buttonStyle("quiet")}
                  />
                ) : (
                  <Button variant="quiet">{auth.logOut}</Button>
                )}
              </form>
            </>
          }
          reading={
            <>
              {days && (
                <section aria-labelledby="reading-days" className="py-8">
                  <MonthPage days={days} today={today()} books={books} />
                </section>
              )}
              {days && <RewardRow days={days} />}
              <ReadingRows user={user} progress={progress} />
            </>
          }
          shelf={
            <>
              <Activity
                username={user.username}
                onDevice={onDevice}
                books={books}
              />
              <AddedBooks user={user} />
              <YourBooks user={user} />
            </>
          }
          friends={
            <>
              <Friends username={user.username} onDevice={onDevice}>
                <FromFriends user={user} books={books} />
              </Friends>
              <Section id="games" title={profile.games}>
                <Scores user={user} away />
              </Section>
              <OtherReaders />
            </>
          }
          awards={<Achievements user={user} />}
          theme={<ThemePicker saved={palette} />}
        />
      </main>
    </PageTransition>
  );
}
