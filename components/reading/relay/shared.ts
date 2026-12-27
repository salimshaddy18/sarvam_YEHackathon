/** A key point of a chapter, and whether the teacher's explanation had it. */
export type Point = { point: string; covered: boolean };

/** A quiz question as the listener gets it: without the answer. */
export type Question = { question: string; options: string[] };

export type Clip = { id: string; seconds: number };

export type Result = {
  score: number;
  /** The questions answered wrongly, counted from 0. */
  wrong: number[];
  outcome: "teach" | "again" | "listen" | "done";
};

export const longest = 6000;
export const shortest = 40;
export const maxClips = 6;
