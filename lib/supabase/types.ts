type ByProfile<Name extends string, Column extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: "profiles";
  referencedColumns: ["id"];
};

/** Something left on one line of a book. */
type Line = {
  id: string;
  user_id: string;
  book: string;
  paragraph: number;
  sentence: number;
  created_at: string;
};

/** The shape of the database. Update it whenever a migration changes a table. */
export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          role: string;
          created_at: string;
          display_name: string;
          genres: string[];
          opening_book: string;
          quirks: string[];
          beloved_book: string;
          motto: string;
          emblem: string;
          frame: string;
          ink: string;
          card_made_at: string | null;
          about: string;
        };
        Insert: never;
        /** The only columns people may change themselves. */
        Update: {
          display_name?: string;
          genres?: string[];
          opening_book?: string;
          quirks?: string[];
          beloved_book?: string;
          motto?: string;
          emblem?: string;
          frame?: string;
          ink?: string;
          card_made_at?: string;
          about?: string;
        };
        Relationships: [];
      };
      reading_habits: {
        Row: {
          user_id: string;
          moment: string | null;
          minutes: number | null;
        };
        Insert: {
          user_id?: string;
          moment?: string | null;
          minutes?: number | null;
        };
        Update: { moment?: string | null; minutes?: number | null };
        Relationships: [];
      };
      reading_progress: {
        Row: {
          user_id: string;
          book: string;
          page: number;
          paragraph: number;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          book: string;
          page: number;
          paragraph: number;
          updated_at?: string;
        };
        Update: {
          page?: number;
          paragraph?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      author_books: {
        Row: {
          slug: string;
          author_id: string;
          title: string;
          blurb: string;
          genre: string;
          language: string;
          opening: string;
          pages: number;
          words: number;
          cover_width: number | null;
          cover_height: number | null;
          created_at: string;
        };
        /** Only through publish_book. */
        Insert: never;
        Update: never;
        Relationships: [ByProfile<"author_books_author_id_fkey", "author_id">];
      };
      author_book_texts: {
        Row: { slug: string; text: string };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "author_book_texts_slug_fkey";
            columns: ["slug"];
            isOneToOne: true;
            referencedRelation: "author_books";
            referencedColumns: ["slug"];
          },
        ];
      };
      reviews: {
        Row: {
          user_id: string;
          book: string;
          rating: number;
          text: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [ByProfile<"reviews_user_id_fkey", "user_id">];
      };
      comments: {
        Row: Line & { text: string };
        Insert: never;
        Update: never;
        Relationships: [ByProfile<"comments_user_id_fkey", "user_id">];
      };
      voice_notes: {
        Row: Line & { seconds: number; transcript: string };
        Insert: never;
        Update: never;
        Relationships: [ByProfile<"voice_notes_user_id_fkey", "user_id">];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      username_taken: { Args: { name: string }; Returns: boolean };
      my_book_counts: {
        Args: Record<string, never>;
        Returns: { book: string; readers: number; likes: number }[];
      };
      publish_book: {
        Args: {
          slug: string;
          title: string;
          blurb: string;
          genre: string;
          language: string;
          opening: string;
          pages: number;
          words: number;
          body: string;
          cover_width?: number;
          cover_height?: number;
        };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
