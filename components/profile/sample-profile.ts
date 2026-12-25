/** Made-up people and activity for designing the screens, until Supabase. */
export const authors = [
  {
    id: "lewis-carroll",
    name: "Lewis Carroll",
    about:
      "The pen name of Charles Lutwidge Dodgson (1832 to 1898), an English writer and mathematician.",
    books: [{ id: "alice", title: "Alice’s Adventures in Wonderland" }],
    reviews: [
      {
        id: "r1",
        name: "Meera (sample)",
        book: "Alice’s Adventures in Wonderland",
        text: "Silly in the best way. I read it aloud to my brother.",
      },
    ],
  },
];

export const sampleProfile = {
  name: "Your name (sample)",
  role: "Reader",
  likedBooks: [{ id: "alice", title: "Alice’s Adventures in Wonderland" }],
  favouriteAuthors: ["lewis-carroll"],
  reviews: [
    {
      id: "r2",
      book: "Alice’s Adventures in Wonderland",
      text: "Sample review: the first chapter pulls you straight in.",
    },
  ],
  games: [{ id: "g1", name: "Scribble", result: "Sample game, 2nd of 4" }],
  friends: [
    { id: "f1", name: "Meera (sample)", status: "Reading now" },
    { id: "f2", name: "Arjun (sample)", status: "Offline" },
  ],
  requests: [{ id: "q1", name: "Kabir (sample)" }],
};
