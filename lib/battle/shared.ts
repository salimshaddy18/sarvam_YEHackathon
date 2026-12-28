import type { Language, Texts } from "../i18n/languages";

// Safe to use in the browser. lib/battle/rooms.ts talks to the database.

/** "scribble" is Book Hunt. Only its name on screen changed. */
export const games = ["scribble", "topic", "story", "guess", "book"] as const;
export type Game = (typeof games)[number];
export const isGame = (value: unknown): value is Game =>
  games.some((game) => game === value);

/** The characters in components/battle/Emote.tsx. */
export const emotes = ["laugh", "clap", "heart", "wow", "fire", "cry"] as const;
/** Special ones. Each is unlocked by the achievement with the same name. */
export const specials = ["ghost", "quill", "boom", "worm", "dragon", "king", "mic", "sleuth"] as const;
/** The hardest ones. private.legends() has the rules. */
export const legends = ["phoenix", "kraken", "robot", "wizard", "whale", "sun"] as const;
export type Special = (typeof specials)[number] | (typeof legends)[number];
export type Emote = (typeof emotes)[number] | Special;
/**
 * The characters for everything else: empty screens, waiting, scenes, results.
 * Emotes are never used there, so an emote you unlock stays special.
 */
export type Crew = "lamp" | "mug" | "clock" | "globe" | "trophy" | "paper" | "pencil" | "eraser";
/** Who stands for each game on its cover. */
export const faces: Record<Game, Crew> = {
  scribble: "lamp",
  topic: "mug",
  story: "paper",
  guess: "globe",
  book: "clock",
};

/** How far someone is with one achievement. private.awards() has the rules. */
export type Award = { emote: Special; have: number; need: number };
/** What people can say with one tap during a game. */
export const phrases = ["wellPlayed", "soClose"] as const;
/** And what they can say in the chat. */
export const quickPhrases = [
  "goodLuck",
  "wellPlayed",
  "soClose",
  "tooEasy",
  "rematch",
] as const;
export type ReactionKind = Emote | (typeof phrases)[number];
export type Sticker = Emote | (typeof quickPhrases)[number];

const isOneOf =
  <T extends string>(list: readonly T[]) =>
  (value: unknown): value is T =>
    list.some((item) => item === value);
export const isEmote = isOneOf<Emote>([...emotes, ...specials, ...legends]);
export const isReaction = isOneOf<ReactionKind>([...emotes, ...specials, ...legends, ...phrases]);
const isSticker = isOneOf<Sticker>([...emotes, ...specials, ...legends, ...quickPhrases]);

export const isLegend = isOneOf<(typeof legends)[number]>(legends);

/** In the chat a sticker is a message like ":laugh:". Null for plain text. */
export function stickerOf(text: string) {
  const kind = /^:(\w+):$/.exec(text)?.[1];
  return isSticker(kind) ? kind : null;
}

/** How someone played a whole game. lib/battle/titles.ts turns it into a title. */
export type Stats = {
  right: number;
  wrong: number;
  /** The usual speed bonus: up to 5, or up to 30 when naming one book. */
  quick: number;
  perfect: number;
  /** Points from the last round. */
  last: number;
};

export type Player = {
  id: string;
  username: string;
  /** The name on their profile. Empty until they choose one. */
  name: string;
  host: boolean;
  me: boolean;
  /** False once they have closed the room for a little while. */
  here: boolean;
  score: number;
  /** In this round: how many books, and the points they earned. */
  found: number;
  gained: number;
  /** In Guess the Book: clues opened in this round, and whether it is over. */
  clues?: number;
  done?: boolean;
  /** In Book Hunt: right answers in a row until now, and what that earned in
   * this round. Missing until the database file for it has run. */
  streak?: number;
  bonus?: number;
  /** Found all four without a mistake. */
  perfect: boolean;
  /** Null until the game is over. */
  stats: Stats | null;
  /** Wants a rematch, and how many games they have won in this room. Missing
   * until the database file for it has run. */
  again?: boolean;
  wins?: number;
  /** In Book with Friends, before the game: the page they are on. */
  page?: number | null;
};

/** Remembers the room of an invite link while someone logs in. */
export const inviteCookie = "battle-invite";

/** Seconds to answer in a round. The host picks one. */
export const roundSeconds = [10, 20, 30] as const;

/** A round of Book Hunt. Times are the server's clock, in milliseconds. */
export type Round = {
  number: number;
  of: number;
  /** "reveal" shows the answers before the next round starts. */
  phase: "ready" | "play" | "reveal";
  endsAt: number;
  /** When the next phase starts. */
  changesAt: number;
  /** Null until the round starts, so nobody sees it early. */
  author: Texts | null;
  /** Eight books to pick from. Null before the round, or when naming. */
  choices: string[] | null;
  mine: { text: string; right: boolean; points: number }[];
  /** Books that players named, with their ids. Empty until the reveal. */
  named: { title: string; by: string[] }[];
  /** A few books that nobody named. */
  missed: string[];
};

/** A round of Guess the Book. Times are the server's clock, in milliseconds. */
export type Guess = {
  number: number;
  of: number;
  phase: "ready" | "play" | "reveal";
  endsAt: number;
  changesAt: number;
  /** The ones you opened. The fifth is the letters of the title: "A_____ F___". */
  clues: (Texts | string)[];
  /** You found it, or used all five clues. */
  done: boolean;
  /** A null title is a skip. */
  tries: { title: string | null; points: number }[];
  /** Null until the reveal. */
  answer: { title: string; by: Texts } | null;
};
export const guessSeconds = 45;
export const guessClues = 5;
/** What the book is worth once this many clues are open. */
export const guessWorth = (clues: number, last: boolean) =>
  (60 - 10 * clues) * (last ? 2 : 1);

/** A book people can search for. The keys are its names, as bookKey() writes them. */
export type Title = {
  id: number;
  title: string;
  keys: string[];
  by: Texts;
};

/** The same as private.book_key() in the database. */
export const bookKey = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c\u200b-\u200d]/g, "")
    .replace(/^\s*(the|a|an)\s+|\s+and\s+|&/g, "")
    .replace(/[\s!-/:-@[-`{-~\u2018-\u201d\u2013\u2014\u2026\u0964]/g, "");

/** The books that fit what someone typed: a name of the book, or its author.
 * `most` leaves room for every book of one author. */
export function findTitles(titles: Title[], typed: string, most = 40) {
  const key = bookKey(typed);
  if (!key) return [];
  const rank = ({ keys, by }: Title) =>
    keys.some((name) => name.startsWith(key))
      ? 0
      : keys.some((name) => name.includes(key))
        ? 1
        : Object.values(by).some((name) => bookKey(name).includes(key))
          ? 2
          : 3;
  return titles
    .map((title) => ({ title, at: rank(title) }))
    .filter(({ at }) => at < 3)
    .toSorted((a, b) => a.at - b.at)
    .slice(0, most)
    .map(({ title }) => title);
}

/** The rounds of Topic Battle, and "read", the last round of Book with Friends.
 * battle.party.kinds has their names. */
export type PartyKind = "hot" | "badly" | "excuse" | "sell" | "read";
/** What someone is called at the end. battle.party.titles has the words. */
export const partyTitles = [
  "dramatic",
  "lawyer",
  "liar",
  "seller",
  "poet",
  "chaos",
  "thinker",
  "sweet",
] as const;
export type PartyTitle = (typeof partyTitles)[number];

export const partySeconds = 20;
/** Points for each vote, and the most the AI gives. private.party_points() adds
 * them up. The last round is double. */
export const partyMarks = { vote: 10, ai: 10 } as const;

type Say = {
  by: string;
  topic: Texts;
  /** Empty for someone who said nothing. */
  text: string;
};
/** A round that is over. */
export type PartyRound = {
  number: number;
  kind: PartyKind;
  /** The most points first. */
  says: (Say & { ai: number; votes: number; total: number; from: string[] })[];
  /** Null if the AI had none. Languages nobody plays in are missing. */
  joke: { by: string; text: Partial<Record<Language, string>> } | null;
};

/** A Topic Battle. Times are the server's clock, in milliseconds. */
export type Party = {
  number: number;
  of: number;
  kind: PartyKind;
  /** "settle" waits for the last words, and "judge" for the AI. */
  phase: "ready" | "talk" | "settle" | "show" | "vote" | "judge" | "reveal";
  changesAt: number;
  /** The answers are in, and someone's screen has to ask for the scores. */
  ready: boolean;
  /** Your own prompt. Null if you are only watching. */
  topic: Texts | null;
  /** What you said in this round. */
  mine: string;
  /** Ids of the players who are done talking, and who have voted. */
  done: string[];
  voted: string[];
  vote: string | null;
  /** In the order they are on stage, each until its own time. */
  says: (Say & { until: number })[];
  /** The round being revealed, or every round once the game is over. */
  rounds: PartyRound[];
  /** By player id, once the game is over. */
  titles: Record<string, PartyTitle> | null;
};

/** Words that only this room's languages have. English is always there. */
type SomeTexts = Partial<Record<Language, string>>;

export const storySeconds = 20;
/** Points in the story game. private.story_points() adds them up. */
export const storyMarks = { hidden: 10, caught: 10, ai: 10 } as const;
export const storyTries = 3;

/** The story game. Times are the server's clock, in milliseconds. */
export type Story = {
  /** Counted from 1. `turns` has the id of who speaks in each one. */
  turn: number;
  turns: string[];
  /** "ready" waits until everyone knows the rules, and "next" says who begins.
   * "hear" is for reading what was just said, "guess" is the last chance to
   * catch someone, and "judge" waits for the AI. */
  phase: "ready" | "next" | "turn" | "settle" | "hear" | "twist" | "guess" | "judge" | "reveal";
  changesAt: number;
  /** The story is over, and someone's screen has to ask for the review. */
  ready: boolean;
  opening: Texts;
  /** Comes after this turn. Null until then. */
  twistAfter: number;
  twist: Texts | null;
  /** Ids of those who are ready to begin. */
  readies: string[];
  /** The secret word of your turn, or else of your next one, and whether it is
   * in the story. Null if you have no turn left. */
  word: Texts | null;
  used: boolean;
  /** Wrong guesses you may still make. */
  tries: number;
  /** What everyone has said. Its words are split at the spaces. */
  parts: { turn: number; by: string; text: string }[];
  /** Every right catch, and your own wrong ones. */
  catches: { by: string; turn: number; spot: number; right: boolean }[];
  /** Where the secret words are. Empty until the reveal, like the results. */
  spots: { turn: number; spot: number }[];
  /** The most points first. */
  results: {
    by: string;
    /** One for each of their turns. */
    words: (Texts & { used: boolean; caughtBy: string | null })[];
    sneak: number;
    catches: number;
    ai: number;
    total: number;
  }[];
  title: SomeTexts | null;
  review: SomeTexts | null;
};
/** What a tap on "Caught you!" came to. */
export type Catch = "right" | "wrong" | "again" | "late" | "failed";

/** What friends can read and play together. lib/battle/quizzes.ts has the questions. */
export const quizBooks = [
  "alice-in-wonderland",
  "jungle-book",
  "wizard-of-oz",
  "treasure-island",
  "hound-of-the-baskervilles",
  "around-the-world",
  "secret-garden",
  "christmas-carol",
  "jekyll-and-hyde",
  "pride-and-prejudice",
] as const;
export const quizSeconds = 15;
/** Points in the questions. public.pick_quiz() adds them up. */
export const quizMarks = { right: 10, fast: 5 } as const;

export const isQuizBook = (value: unknown): value is (typeof quizBooks)[number] =>
  quizBooks.some((one) => one === value);

export type QuizQuestion = {
  /** Something that happens, or a line that someone says. */
  kind: "fact" | "line";
  text: Texts;
  options: Texts[];
};
/** The questions of Book with Friends. Times are the server's clock, in
 * milliseconds. After "done" comes the last round, in room.party. */
export type Quiz = {
  number: number;
  of: number;
  phase: "ready" | "ask" | "show" | "done";
  changesAt: number;
  question: QuizQuestion | null;
  /** Your own pick, 0 to 3. */
  mine: number | null;
  /** Ids of the players who have answered. */
  done: string[];
  /** Both hidden until "show". */
  answer: number | null;
  picks: { by: string; choice: number }[];
  /** How many each player got right. Null until "done". */
  right: Record<string, number> | null;
};
/** The book that a room is reading. */
export type Reading = {
  book: string;
  readBy: number;
};

export type Message = {
  id: number;
  text: string;
  me: boolean;
  username: string;
  name: string;
};

/** The name of a message under battle.verdicts. */
export type Verdict = "right" | "wrong" | "again" | "late" | "failed";

/** What each right answer earns on top, from the third in a row. */
export const rowPoints = (row: number, last: boolean) =>
  row < 3 ? 0 : last ? 10 : 5;

/** How to answer in Book Hunt: tap covers, or name one book. */
export const answerWays = ["pick", "type", "say"] as const;
export type AnswerWay = (typeof answerWays)[number];
export const isAnswerWay = isOneOf<AnswerWay>(answerWays);

export type Room = {
  code: string;
  game: Game;
  status: "waiting" | "playing" | "finished";
  seats: number;
  seconds: number;
  /** Players name a book instead of picking them. */
  typing: boolean;
  /** And they say it out loud. Missing until the database file for it has run. */
  voice?: boolean;
  /** The server's clock when it sent this, in milliseconds. */
  now: number;
  /** Null unless a game is being played. */
  round: Round | null;
  /** Null unless this is a Topic Battle that has started. */
  party?: Party | null;
  /** Null unless this is a story that has started. */
  story?: Story | null;
  /** Null unless this is Book with Friends. The questions come once it starts. */
  reading?: Reading | null;
  quiz?: Quiz | null;
  /** Null unless Guess the Book is being played. */
  guess?: Guess | null;
  /** The English names of the game's authors. Empty until it is over. */
  authors: string[];
  /** Your best score this way of playing. Null for guests and during a game. */
  best: {
    score: number;
    fresh: boolean;
    /** The best one before this game. */
    before?: number | null;
  } | null;
  /** From the last few seconds. */
  reactions: { id: number; kind: ReactionKind; by: string }[];
  players: Player[];
  messages: Message[];
};

export type MyRoom = Pick<Room, "code" | "game" | "seats"> & {
  players: number;
};

/** What an account keeps from its games. */
export type Battles = {
  /** Games with at least one other player. */
  played: number;
  won: number;
  /** Best scores, or null if never played that way. */
  pick: number | null;
  type: number | null;
  topic: number | null;
  /** Missing until the database file for it has run. */
  guess?: number | null;
  story?: number | null;
  book?: number | null;
  friends: { username: string; name: string; mine: number; theirs: number }[];
};

/** One game you finished. */
export type PastGame = {
  id: string;
  game: Game;
  players: number;
  score: number;
  /** In India, like 2026-12-27. */
  day: string;
  /** Only with two players, and never for a guest. */
  rival: { username: string; name: string; score: number } | null;
  /** Null when you played alone, or if nobody knows. */
  result: "won" | "lost" | "draw" | null;
};

/** The best scores since Monday, of you and your friends. */
export const ways = ["pick", "type", "topic", "story", "guess", "book"] as const;
export type FriendScores = {
  friends: number;
  scores: (Pick<Player, "username" | "name" | "me" | "score"> & {
    way: (typeof ways)[number];
    place: number;
  })[];
};

/** The name of a message under battle.errors. */
export type RoomError =
  | "codeShape"
  | "noRoom"
  | "roomStarted"
  | "roomFull"
  | "notHost"
  | "needFriends"
  /** The local test account is not in the database, so it cannot play. */
  | "needAccount"
  | "failed";

/** "k7 qp" becomes "K7QP". Null if it cannot be a room code. */
export function toCode(text: unknown) {
  const code = String(text ?? "").replace(/[\s-]/g, "").toUpperCase();
  return /^[A-HJKMNP-Z2-9]{4}$/.test(code) ? code : null;
}

/** What to call a player. Guests get the end of their id, to tell them apart. */
export function playerName(
  { name, username }: Pick<Player, "name" | "username">,
  guest: string,
) {
  if (name) return name;
  return username.startsWith("guest_")
    ? `${guest} ${username.slice(-4)}`
    : username;
}
