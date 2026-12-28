"use client";

import { useCallback, useEffect, useState } from "react";
import { deleteAudio, loadAudio } from "./audio";
import { db, missingTable, myId, newId } from "./db";
import {
  anchorKey,
  noMarks,
  useStored,
  type Anchor,
  type Comment,
  type Marks,
  type Note,
  type PageMark,
  type Review,
  type VoiceNote,
} from "./storage";

export type Shelf = { books: Record<string, Marks>; authors: string[] };
const emptyShelf: Shelf = { books: {}, authors: [] };

export type Action =
  | { type: "highlight"; book: string; anchor: Anchor; on: boolean }
  | { type: "addComment"; book: string; comment: Comment }
  | { type: "deleteComment"; book: string; id: string }
  | { type: "addVoice"; book: string; note: VoiceNote }
  | { type: "transcript"; book: string; id: string; text: string }
  | { type: "deleteVoice"; book: string; id: string }
  | { type: "addNote"; book: string; note: Note }
  | { type: "deleteNote"; book: string; id: string }
  | { type: "addBookmark"; book: string; mark: PageMark }
  | { type: "deleteBookmark"; book: string; id: string }
  | { type: "like"; book: string; on: boolean }
  | { type: "review"; book: string; review: Review | null }
  | { type: "author"; author: string; on: boolean };

/** Adds something, unless it is already there from an earlier try. */
const put = <T extends { id: string }>(list: T[], item: T) =>
  list.some(({ id }) => id === item.id) ? list : [...list, item];

function changeBook(marks: Marks, action: Action): Partial<Marks> {
  switch (action.type) {
    case "highlight": {
      const key = anchorKey(action.anchor);
      const others = marks.highlights.filter((other) => other !== key);
      return { highlights: action.on ? [...others, key] : others };
    }
    case "addComment":
      return { comments: put(marks.comments, action.comment) };
    case "deleteComment":
      return { comments: marks.comments.filter((c) => c.id !== action.id) };
    case "addVoice":
      return { voiceNotes: put(marks.voiceNotes, action.note) };
    case "transcript":
      return {
        voiceNotes: marks.voiceNotes.map((note) =>
          note.id === action.id ? { ...note, transcript: action.text } : note,
        ),
      };
    case "deleteVoice":
      return { voiceNotes: marks.voiceNotes.filter((n) => n.id !== action.id) };
    case "addNote":
      return { notes: put(marks.notes, action.note) };
    case "deleteNote":
      return { notes: marks.notes.filter((n) => n.id !== action.id) };
    case "addBookmark":
      return { bookmarks: put(marks.bookmarks, action.mark) };
    case "deleteBookmark":
      return { bookmarks: marks.bookmarks.filter((m) => m.id !== action.id) };
    case "like":
      return { liked: action.on };
    case "review":
      return { review: action.review };
    case "author":
      return {};
  }
}

function apply(shelf: Shelf, action: Action): Shelf {
  if (action.type === "author") {
    const others = shelf.authors.filter((other) => other !== action.author);
    return {
      ...shelf,
      authors: action.on ? [...others, action.author] : others,
    };
  }
  const before = { ...noMarks, ...shelf.books[action.book] };
  return {
    ...shelf,
    books: {
      ...shelf.books,
      [action.book]: { ...before, ...changeBook(before, action) },
    },
  };
}

type Unsaved = { key: string; action: Action };
/** For browsers that store nothing. */
const inMemory: Record<string, Unsaved[]> = {};
const unsavedKey = (username: string) => `bookedin:unsaved:${username}`;

/** Changes that are on screen but not in Supabase yet, oldest first. */
function getUnsaved(username: string): Unsaved[] {
  try {
    const stored = localStorage.getItem(unsavedKey(username));
    return stored ? JSON.parse(stored) : (inMemory[username] ?? []);
  } catch {
    return inMemory[username] ?? [];
  }
}

function setUnsaved(username: string, list: Unsaved[]) {
  inMemory[username] = list;
  try {
    if (list.length > 0)
      localStorage.setItem(unsavedKey(username), JSON.stringify(list));
    else localStorage.removeItem(unsavedKey(username));
  } catch {
    // Then they are kept only while the app is open.
  }
}

/** "later" when nobody answered, "refused" when trying again cannot help. */
type Sent = "saved" | "later" | "refused";

const answerOf = (error: { code?: string } | null, status = 0): Sent => {
  // Saved by an earlier try whose answer never came back.
  if (!error || error.code === "23505" || status === 409) return "saved";
  return status === 0 || status === 401 || status === 429 || status >= 500
    ? "later"
    : "refused";
};

/** Writes one change to Supabase. */
async function send(action: Action): Promise<Sent> {
  const supabase = db();
  const me = await myId();
  if (!supabase || !me) return "later";
  const ok = async (
    request: PromiseLike<{ error: { code?: string } | null; status: number }>,
  ) => {
    const { error, status } = await request;
    return answerOf(error, status);
  };

  switch (action.type) {
    case "highlight": {
      const row = { user_id: me, book: action.book, ...action.anchor };
      return ok(
        action.on
          ? supabase.from("highlights").upsert(row, { ignoreDuplicates: true })
          : supabase.from("highlights").delete().match(row),
      );
    }
    case "addComment": {
      const { id, paragraph, sentence, text } = action.comment;
      return ok(
        supabase
          .from("comments")
          .insert({ id, book: action.book, paragraph, sentence, text }),
      );
    }
    case "deleteComment":
      return ok(supabase.from("comments").delete().eq("id", action.id));
    case "addVoice": {
      const { id, paragraph, sentence, seconds, transcript } = action.note;
      const audio = await loadAudio(id).catch(() => undefined);
      if (!audio) return "refused";
      const { error } = await supabase.storage
        .from("voice-notes")
        .upload(`${me}/${id}`, audio, {
          contentType: audio.type.split(";")[0],
        });
      // Storage names its codes differently, but it means the same by them.
      const { status, statusCode } = (error ?? {}) as Record<string, unknown>;
      const uploaded = answerOf(error && {}, Number(statusCode ?? status) || 0);
      if (uploaded !== "saved") return uploaded;
      return ok(
        supabase.from("voice_notes").insert({
          id,
          book: action.book,
          paragraph,
          sentence,
          seconds,
          transcript,
        }),
      );
    }
    case "transcript":
      return ok(
        supabase
          .from("voice_notes")
          .update({ transcript: action.text.slice(0, 2000) })
          .eq("id", action.id),
      );
    case "deleteVoice":
      deleteAudio(action.id).catch(() => {});
      await supabase.storage.from("voice-notes").remove([`${me}/${action.id}`]);
      return ok(supabase.from("voice_notes").delete().eq("id", action.id));
    case "addNote": {
      const { id, paragraph, text } = action.note;
      return ok(
        supabase
          .from("notes")
          .insert({ id, book: action.book, paragraph, text }),
      );
    }
    case "deleteNote":
      return ok(supabase.from("notes").delete().eq("id", action.id));
    case "addBookmark":
      return ok(
        supabase
          .from("bookmarks")
          .insert({ ...action.mark, book: action.book }),
      );
    case "deleteBookmark":
      return ok(supabase.from("bookmarks").delete().eq("id", action.id));
    case "like": {
      const row = { user_id: me, book: action.book };
      return ok(
        action.on
          ? supabase.from("likes").upsert(row, { ignoreDuplicates: true })
          : supabase.from("likes").delete().match(row),
      );
    }
    case "review": {
      const row = { user_id: me, book: action.book };
      return ok(
        action.review
          ? supabase.from("reviews").upsert({
              ...row,
              ...action.review,
              updated_at: new Date().toISOString(),
            })
          : supabase.from("reviews").delete().match(row),
      );
    }
    case "author": {
      const row = { user_id: me, author: action.author };
      return ok(
        action.on
          ? supabase
              .from("favourite_authors")
              .upsert(row, { ignoreDuplicates: true })
          : supabase.from("favourite_authors").delete().match(row),
      );
    }
  }
}

type Row = {
  id: string;
  user_id: string;
  book: string;
  paragraph: number;
  sentence: number;
  letter: number;
  text: string;
  rating: number;
  seconds: number;
  transcript: string;
  author: string;
  profiles: { username: string } | null;
};

/**
 * With a book: everything on its pages, other people's comments included.
 * Without one: your likes, reviews and favourite authors, for Profile.
 */
async function load(book?: string): Promise<Shelf | "missing" | "failed"> {
  const supabase = db();
  const me = await myId();
  if (!supabase || !me) return "failed";

  const from = (table: string, columns = "*") => {
    const query = supabase.from(table).select(columns);
    return book ? query.eq("book", book) : query;
  };
  const shared = (table: string) =>
    from(table, "*, profiles(username)").order("created_at");
  const none = Promise.resolve({ data: [], error: null });

  const results = await Promise.all([
    from("likes"),
    from("reviews").eq("user_id", me),
    book ? none : supabase.from("favourite_authors").select("*"),
    book ? from("highlights") : none,
    book ? shared("comments") : none,
    book ? shared("voice_notes") : none,
    book ? from("notes").order("created_at") : none,
    book ? from("bookmarks") : none,
  ]);
  // Bookmarks came later. Without their table, everything else still works.
  const error = results.find(
    (result, index) =>
      result.error && !(index === 7 && missingTable(result.error)),
  )?.error;
  if (error) return missingTable(error) ? "missing" : "failed";

  const [
    likes,
    reviews,
    authors,
    highlights,
    comments,
    voices,
    notes,
    bookmarks,
  ] = results.map((result) => (result.data ?? []) as unknown as Row[]);
  const books: Record<string, Marks> = {};
  const of = (row: Row) => (books[row.book] ??= structuredClone(noMarks));
  const by = (row: Row) =>
    row.user_id === me
      ? undefined
      : { id: row.user_id, name: row.profiles?.username ?? "" };

  for (const row of likes) of(row).liked = true;
  for (const row of reviews)
    of(row).review = { rating: row.rating, text: row.text };
  for (const row of highlights) of(row).highlights.push(anchorKey(row));
  for (const row of comments) {
    const { id, paragraph, sentence, text } = row;
    of(row).comments.push({ id, paragraph, sentence, text, by: by(row) });
  }
  for (const row of voices) {
    const { id, paragraph, sentence, seconds, transcript } = row;
    of(row).voiceNotes.push({
      id,
      paragraph,
      sentence,
      seconds,
      transcript,
      by: by(row),
    });
  }
  for (const row of notes) {
    const { id, paragraph, text } = row;
    of(row).notes.push({ id, paragraph, text });
  }
  for (const row of bookmarks) {
    const { id, paragraph, letter } = row;
    of(row).bookmarks.push({ id, paragraph, letter });
  }
  return { books, authors: authors.map((row) => row.author) };
}

// One thing at a time on the whole page, so a reload never overtakes a save.
let queue: Promise<unknown> = Promise.resolve();
const next = (task: () => Promise<unknown>) => {
  queue = queue.then(task).catch(() => {});
};

/** How often we try again while something waits to be saved. */
const retryEvery = 15_000;

/**
 * What a person has marked. Real accounts keep it in Supabase; the test account,
 * and a database without the tables yet, keep it in this browser. Changes show
 * at once and save behind. Without a connection they wait in this browser, and
 * go to Supabase when it is back. If Supabase refuses one, we reload what was
 * really saved.
 */
export function useShelf(username: string, onDevice: boolean, book?: string) {
  const [stored, store] = useStored(`bookedin:shelf:${username}`, emptyShelf);
  const [remote, setRemote] = useState<Shelf | null>(null);
  const [missing, setMissing] = useState(false);
  const [problem, setProblem] = useState<
    "" | "loadFailed" | "syncFailed" | "savedHere"
  >("");
  const local = onDevice || missing || !db();

  const fetchShelf = useCallback(async () => {
    const result = await load(book);
    if (result === "missing") return setMissing(true);
    const unsaved = getUnsaved(username).map(({ action }) => action);
    if (result === "failed") {
      setRemote((now) => unsaved.reduce(apply, now ?? emptyShelf));
      return setProblem(unsaved.length > 0 ? "savedHere" : "loadFailed");
    }
    // They may have marked something while this was loading.
    setRemote(unsaved.reduce(apply, result));
    setProblem((now) => (now === "loadFailed" ? "" : now));
  }, [book, username]);

  const sendAll = useCallback(async () => {
    let first: Unsaved | undefined;
    while ((first = getUnsaved(username)[0])) {
      const { key, action } = first;
      const answer = await send(action).catch((): Sent => "later");
      if (answer === "later") return setProblem("savedHere");
      setUnsaved(
        username,
        getUnsaved(username).filter((other) => other.key !== key),
      );
      if (answer === "refused") {
        setProblem("syncFailed");
        await fetchShelf();
      }
    }
    setProblem((now) => (now === "savedHere" ? "" : now));
  }, [username, fetchShelf]);

  const refresh = useCallback(() => {
    if (local) return;
    next(sendAll);
    next(fetchShelf);
  }, [local, sendAll, fetchShelf]);

  // Friends may have written something while we were away.
  useEffect(() => {
    refresh();
    const back = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, [refresh]);

  const waiting = problem === "savedHere";
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => next(sendAll), retryEvery);
    return () => clearInterval(timer);
  }, [waiting, sendAll]);

  const act = (action: Action) => {
    if (local) return store((now) => apply(now, action));
    setProblem((now) => (now === "savedHere" ? now : ""));
    setRemote((now) => apply(now ?? emptyShelf, action));
    setUnsaved(username, [...getUnsaved(username), { key: newId(), action }]);
    next(sendAll);
    return true;
  };

  return { shelf: local ? stored : remote, act, refresh, problem };
}
