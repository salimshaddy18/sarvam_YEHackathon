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
        };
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
    };
    Views: { [_ in never]: never };
    Functions: {
      username_taken: { Args: { name: string }; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
