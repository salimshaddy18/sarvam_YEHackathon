// Safe to use in the browser. lib/battle/rooms.ts talks to the database.

export const games = ["scribble", "topic", "book"] as const;
export type Game = (typeof games)[number];
export const isGame = (value: unknown): value is Game =>
  games.some((game) => game === value);

export type Player = {
  id: string;
  username: string;
  /** The name on their profile. Empty until they choose one. */
  name: string;
  host: boolean;
  me: boolean;
  /** False once they have closed the room for a little while. */
  here: boolean;
};

export type Room = {
  code: string;
  game: Game;
  status: "waiting" | "playing" | "finished";
  seats: number;
  players: Player[];
};

export type MyRoom = Pick<Room, "code" | "game" | "seats"> & {
  players: number;
};

/** The name of a message under battle.errors. */
export type RoomError =
  | "codeShape"
  | "noRoom"
  | "roomStarted"
  | "roomFull"
  | "failed";

/** "k7 qp" becomes "K7QP". Null if it cannot be a room code. */
export function toCode(text: unknown) {
  const code = String(text ?? "").replace(/[\s-]/g, "").toUpperCase();
  return /^[A-HJKMNP-Z2-9]{4}$/.test(code) ? code : null;
}

/** What to call a player. Guests get the end of their id, to tell them apart. */
export function playerName({ name, username }: Player, guest: string) {
  if (name) return name;
  return username.startsWith("guest_")
    ? `${guest} ${username.slice(-4)}`
    : username;
}
