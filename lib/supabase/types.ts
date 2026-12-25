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
    };
    Views: { [_ in never]: never };
    Functions: {
      username_taken: { Args: { name: string }; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
