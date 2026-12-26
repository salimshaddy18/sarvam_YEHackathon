import { Play } from "lucide-react";
import Image from "next/image";
import type { Messages } from "@/lib/i18n/messages/en";
import styles from "./landing.module.css";

/** The heights of the bars in the voice note, as a share of the row. */
const voice = [30, 55, 90, 45, 70, 100, 60, 35, 80, 50, 95, 65, 40, 75, 30, 50];

/**
 * What the app is for, in one picture: a classic opens, a line is marked, and
 * friends answer on it. The page is the real first page of the book.
 */
export function BookScene({ t }: { t: Messages["landing"] }) {
  return (
    <div role="img" aria-label={t.scene} className={styles.scene}>
      <div aria-hidden className={styles.book}>
        <div className={styles.page}>
          <div lang="en" className={styles.text}>
            <p className="hidden pb-[2.4cqw] text-center text-[3.4cqw] font-medium lg:block">
              Down the Rabbit-Hole
            </p>
            <p>
              <span className="hidden lg:inline">
                <span className="float-left pr-[1cqw] text-[8.2cqw] leading-[7.6cqw] text-accent">
                  A
                </span>
                lice was beginning to get very tired of sitting by her sister on
                the bank, and of having nothing to do: once or twice she had
                peeped into the book her sister was reading, but it had no
                pictures or conversations in it,{" "}
              </span>
              <span className="lg:hidden">
                …it had no pictures or conversations in it,{" "}
              </span>
              <span className={styles.mark}>
                “and what is the use of a book,” thought Alice “without pictures
                or conversations?”
              </span>
            </p>
            <p className="indent-[1.5em]">
              So she was considering in her own mind (as well as she could, for
              the hot day made her feel very sleepy and stupid), whether the
              pleasure of making a
            </p>
          </div>
        </div>

        <div className={styles.lid}>
          <div className={styles.turn}>
            <div className={styles.front}>
              <Image
                src="/editions/alice-in-wonderland.jpg"
                alt=""
                fill
                sizes="(min-width: 1024px) 540px, 320px"
                loading="eager"
                className="object-cover"
              />
            </div>
            <div className={styles.back}>
              <span className="relative block h-full">
                <Image
                  src="/paintings/alice-in-wonderland.jpg"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 540px, 320px"
                  loading="eager"
                  className="object-cover"
                />
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className={`${styles.note} ${styles.first} flex max-w-[300px] items-start gap-3 p-3 pr-4`}
      >
        <span className={`${styles.face} bg-highlight text-ink`}>
          {t.friendOne[0]}
        </span>
        <span className="text-sm">
          <span className="block font-medium">{t.friendOne}</span>
          <span className="block">{t.comment}</span>
        </span>
      </div>
      <div
        aria-hidden
        className={`${styles.note} ${styles.second} items-center gap-3 p-3 pr-4`}
      >
        <span className={`${styles.face} bg-accent text-on-accent`}>
          {t.friendTwo[0]}
        </span>
        <span className="text-sm">
          <span className="block font-medium">{t.friendTwo}</span>
          <span className={styles.voice}>
            <Play size={16} strokeWidth={1.5} fill="currentColor" />
            {voice.map((height, index) => (
              <i key={index} style={{ height: `${height}%` }} />
            ))}
          </span>
        </span>
      </div>
    </div>
  );
}
