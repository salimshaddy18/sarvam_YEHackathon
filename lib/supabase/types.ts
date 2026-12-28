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
      profile_settings: {
        Row: { user_id: string; visibility: string };
        Insert: { user_id?: string; visibility: string };
        Update: { visibility?: string };
        Relationships: [];
      };
      relays: {
        Row: {
          id: string;
          book: string;
          chapters: number;
          chapter: number;
          creator: string;
          partner: string;
          teacher: string;
          stage: string;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          ByProfile<"relays_creator_fkey", "creator">,
          ByProfile<"relays_partner_fkey", "partner">,
        ];
      };
      relay_turns: {
        Row: {
          id: string;
          relay_id: string;
          chapter: number;
          teacher: string;
          transcript: string;
          points: unknown;
          clips: unknown;
          score: number | null;
          passed: boolean | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      my_endings: {
        Row: {
          id: string;
          user_id: string;
          book: string;
          language: string;
          wish: string;
          story: string;
          created_at: string;
        };
        Insert: {
          book: string;
          language: string;
          wish: string;
          story: string;
        };
        Update: never;
        Relationships: [];
      };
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
      reading_days: {
        Row: { user_id: string; day: string; book: string; seconds: number };
        Insert: never;
        Update: never;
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
          is_private: boolean;
          writer: string | null;
          writer_slug: string | null;
          credit: string | null;
        };
        /** Only through publish_book and add_private_book. */
        Insert: never;
        Update: never;
        Relationships: [ByProfile<"author_books_author_id_fkey", "author_id">];
      };
      friendships: {
        Row: {
          requester: string;
          addressee: string;
          status: string;
          created_at: string;
        };
        Insert: { addressee: string };
        Update: { status?: string };
        Relationships: [
          ByProfile<"friendships_requester_fkey", "requester">,
          ByProfile<"friendships_addressee_fkey", "addressee">,
        ];
      };
      hidden_books: {
        Row: { book: string };
        /** Only through admin_hide_book. */
        Insert: never;
        Update: never;
        Relationships: [];
      };
      book_shares: {
        Row: { slug: string; user_id: string; created_at: string };
        /** Only through share_book. */
        Insert: never;
        Update: never;
        Relationships: [];
      };
      book_characters: {
        Row: {
          book: string;
          language: string;
          people: unknown;
          created_at: string;
        };
        /** Only through save_book_characters. */
        Insert: never;
        Update: never;
        Relationships: [];
      };
      book_tips: {
        Row: {
          sender: string;
          receiver: string;
          book: string;
          created_at: string;
        };
        /** Only through send_book. */
        Insert: never;
        Update: never;
        Relationships: [
          ByProfile<"book_tips_sender_fkey", "sender">,
          ByProfile<"book_tips_receiver_fkey", "receiver">,
        ];
      };
      book_writers: {
        Row: {
          slug: string;
          name: string;
          born: number | null;
          died: number | null;
          about: Partial<Record<string, string>>;
          wiki: Partial<Record<string, string>>;
          created_at: string;
        };
        /** Only through save_book_writer. */
        Insert: never;
        Update: never;
        Relationships: [];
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
      review_translations: {
        Row: {
          source: string;
          language: string;
          source_language: string;
          text: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      chapter_summaries: {
        Row: {
          book: string;
          chapter: number;
          language: string;
          text: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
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
      change_username: { Args: { p_name: string }; Returns: undefined };
      delete_account: { Args: never; Returns: undefined };
      /** The columns of a card, with the reading habit. */
      my_card: { Args: never; Returns: unknown };
      /** Friend rows for components/profile/friends.ts. */
      my_friends: { Args: never; Returns: unknown };
      /** ReaderRow from lib/readers.ts, or null. */
      reader_profile: { Args: { p_reader: string }; Returns: unknown };
      my_friend_link: { Args: never; Returns: string | null };
      /** ReaderRow from lib/readers.ts, or null. */
      friend_link_from: { Args: { p_code: string }; Returns: unknown };
      use_friend_link: { Args: { p_code: string }; Returns: boolean };
      start_relay: {
        Args: { p_book: string; p_chapters: number; p_friend?: string };
        Returns: string | null;
      };
      explain_relay: {
        Args: {
          p_relay: string;
          p_transcript: string;
          p_points: unknown;
          p_quiz: unknown;
          p_clips: unknown;
        };
        Returns: boolean;
      };
      /** Question[] from components/reading/relay/shared.ts. */
      relay_quiz: { Args: { p_relay: string }; Returns: unknown };
      /** Result from components/reading/relay/shared.ts. */
      answer_relay: {
        Args: { p_relay: string; p_choices: number[] };
        Returns: unknown;
      };
      username_taken: { Args: { name: string }; Returns: boolean };
      my_book_counts: {
        Args: Record<string, never>;
        Returns: { book: string; readers: number; likes: number }[];
      };
      add_private_book: {
        Args: {
          slug: string;
          title: string;
          writer: string;
          writer_slug: string | null;
          blurb: string;
          genre: string;
          language: string;
          opening: string;
          pages: number;
          words: number;
          body: string;
        };
        Returns: undefined;
      };
      share_book: {
        Args: { p_book: string; p_friend: string };
        Returns: string;
      };
      /** Returns the list that is saved. */
      save_book_characters: {
        Args: {
          p_key: string;
          p_book: string;
          p_language: string;
          p_people: unknown;
        };
        Returns: unknown;
      };
      /** False when today's answers are used up. */
      count_book_talk: { Args: Record<string, never>; Returns: boolean };
      /** Whether it was sent. */
      send_book: {
        Args: { p_book: string; p_friend: string };
        Returns: boolean;
      };
      save_book_writer: {
        Args: {
          p_key: string;
          p_slug: string;
          p_name: string;
          p_born: number | null;
          p_died: number | null;
          p_about: Partial<Record<string, string>>;
          p_wiki: Partial<Record<string, string>>;
        };
        Returns: boolean;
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
      save_review_translation: {
        Args: {
          p_key: string;
          p_source: string;
          p_language: string;
          p_source_language: string;
          p_text: string;
        };
        Returns: boolean;
      };
      /** Adds to today, for the person who is logged in. */
      add_reading_time: {
        Args: { p_book: string; p_seconds: number };
        Returns: undefined;
      };
      /** Returns the text that is saved. */
      am_i_admin: { Args: Record<string, never>; Returns: boolean };
      /** The admin functions refuse everyone else. */
      admin_overview: {
        Args: Record<string, never>;
        Returns: Record<
          | "accounts"
          | "guests"
          | "readers"
          | "published"
          | "private"
          | "reviews"
          | "comments"
          | "games",
          number
        > & {
          days: {
            day: string;
            visitors: number;
            joined: number;
            readers: number;
          }[];
          log: {
            admin: string;
            action:
              | "block"
              | "unblock"
              | "deletePerson"
              | "hide"
              | "show"
              | "edit"
              | "deleteBook"
              | "deleteWords";
            about: string;
            at: string;
          }[];
        };
      };
      admin_people: {
        Args: { p_search: string; p_offset: number };
        Returns: {
          id: string;
          username: string;
          display_name: string | null;
          email: string;
          guest: boolean;
          admin: boolean;
          blocked: boolean;
          joined: string;
          seen: string | null;
          books: number;
          words: number;
        }[];
      };
      admin_block: {
        Args: { p_user: string; p_blocked: boolean };
        Returns: undefined;
      };
      admin_delete_person: { Args: { p_user: string }; Returns: undefined };
      admin_book_counts: {
        Args: Record<string, never>;
        Returns: {
          book: string;
          readers: number;
          likes: number;
          reviews: number;
        }[];
      };
      admin_hide_book: {
        Args: { p_book: string; p_hidden: boolean };
        Returns: undefined;
      };
      admin_edit_book: {
        Args: {
          p_slug: string;
          p_title: string;
          p_credit: string;
          p_blurb: string;
          p_genre: string;
        };
        Returns: undefined;
      };
      /** Returns who published it. */
      admin_delete_book: { Args: { p_slug: string }; Returns: string };
      admin_words: {
        Args: { p_offset: number };
        Returns: {
          kind: "review" | "comment" | "voice";
          id: string;
          user_id: string;
          username: string;
          book: string;
          words: string;
          rating: number | null;
          at: string;
        }[];
      };
      admin_delete_words: {
        Args: { p_kind: string; p_id: string };
        Returns: undefined;
      };
      count_visit: {
        Args: { p_key: string; p_visitor: string; p_place: string };
        Returns: undefined;
      };
      save_chapter_summary: {
        Args: {
          p_key: string;
          p_book: string;
          p_chapter: number;
          p_language: string;
          p_text: string;
        };
        Returns: string | null;
      };
      save_chapter_voice: {
        Args: {
          p_key: string;
          p_book: string;
          p_chapter: number;
          p_language: string;
          /** An mp3 in base64. */
          p_audio: string;
        };
        Returns: boolean;
      };
      /** The saved mp3 in base64, or null. */
      chapter_voice: {
        Args: { p_book: string; p_chapter: number; p_language: string };
        Returns: string | null;
      };
      create_room: { Args: { p_game: string }; Returns: string };
      join_room: { Args: { p_code: string }; Returns: string };
      leave_room: { Args: { p_code: string }; Returns: undefined };
      /** A Room from lib/battle/shared.ts, or null. */
      room_state: { Args: { p_code: string }; Returns: unknown };
      rematch: {
        Args: { p_code: string; p_key?: string; p_topic?: unknown };
        Returns: string;
      };
      start_guess: { Args: { p_code: string }; Returns: string };
      guess_book: {
        Args: { p_code: string; p_round: number; p_clues: number; p_title: number | null };
        Returns: string;
      };
      guess_titles: { Args: Record<string, never>; Returns: unknown };
      start_scribble: {
        Args: { p_code: string; p_seconds: number; p_typing: boolean; p_voice?: boolean };
        Returns: string;
      };
      answer_scribble: {
        Args: { p_code: string; p_round: number; p_text: string };
        Returns: string;
      };
      choose_game: {
        Args: { p_key: string; p_code: string; p_game: string; p_book?: string | null };
        Returns: string;
      };
      create_book_room: { Args: { p_key: string; p_book: string }; Returns: string | null };
      start_quiz: { Args: { p_key: string; p_code: string; p_quiz: unknown }; Returns: string };
      pick_quiz: { Args: { p_code: string; p_number: number; p_choice: number }; Returns: boolean };
      start_story: {
        Args: { p_key: string; p_code: string; p_story: unknown };
        Returns: string;
      };
      say_story: {
        Args: {
          p_key: string;
          p_code: string;
          p_turn: number;
          p_text: string;
          p_typed: boolean;
          p_language: string;
        };
        Returns: boolean;
      };
      finish_story: { Args: { p_code: string; p_turn: number }; Returns: undefined };
      catch_story: {
        Args: { p_code: string; p_turn: number; p_spot: number };
        Returns: string;
      };
      claim_story: { Args: { p_key: string; p_code: string }; Returns: unknown };
      save_story: {
        Args: { p_key: string; p_code: string; p_verdict: unknown };
        Returns: boolean;
      };
      start_party: {
        Args: { p_key: string; p_code: string; p_rounds: unknown };
        Returns: string;
      };
      say_party: {
        Args: {
          p_key: string;
          p_code: string;
          p_number: number;
          p_text: string;
          p_typed: boolean;
          p_language: string;
        };
        Returns: boolean;
      };
      finish_party: { Args: { p_code: string; p_number: number }; Returns: undefined };
      vote_party: {
        Args: { p_code: string; p_number: number; p_vote: string };
        Returns: boolean;
      };
      /** What claimParty() in lib/battle/rooms.ts returns. */
      claim_party: { Args: { p_key: string; p_code: string }; Returns: unknown };
      save_party: {
        Args: { p_key: string; p_code: string; p_number: number; p_verdict: unknown };
        Returns: boolean;
      };
      send_room_message: {
        Args: { p_code: string; p_text: string };
        Returns: boolean;
      };
      send_reaction: {
        Args: { p_code: string; p_kind: string };
        Returns: boolean;
      };
      /** Battles from lib/battle/shared.ts, or null. */
      my_battles: { Args: never; Returns: unknown };
      my_history: { Args: never; Returns: unknown };
      /** FriendScores from lib/battle/shared.ts. */
      friend_scores: { Args: never; Returns: unknown };
      /** Award[] from lib/battle/shared.ts. */
      my_awards: { Args: never; Returns: unknown };
      /** Award[] too: the legendary ones. */
      my_legends: { Args: never; Returns: unknown };
      my_rooms: {
        Args: never;
        Returns: {
          code: string;
          game: string;
          players: number;
          seats: number;
        }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
