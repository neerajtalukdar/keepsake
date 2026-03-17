export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          name: string | null
          avatar_url: string | null
          couple_id: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string | null
          avatar_url?: string | null
          couple_id?: string | null
        }
        Update: {
          name?: string | null
          avatar_url?: string | null
          couple_id?: string | null
        }
        Relationships: []
      }
      couples: {
        Row: {
          id: string
          invite_code: string
          created_at: string
        }
        Insert: {
          id?: string
          invite_code: string
        }
        Update: {
          invite_code?: string
        }
        Relationships: []
      }
      couple_members: {
        Row: {
          id: string
          couple_id: string
          user_id: string
          role: 'creator' | 'partner'
          joined_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          user_id: string
          role: 'creator' | 'partner'
        }
        Update: {
          role?: 'creator' | 'partner'
        }
        Relationships: []
      }
      memories: {
        Row: {
          id: string
          couple_id: string
          author_id: string
          title: string
          description: string | null
          date: string
          photo_paths: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          author_id: string
          title: string
          description?: string | null
          date?: string
          photo_paths?: string[] | null
        }
        Update: {
          title?: string
          description?: string | null
          date?: string
          photo_paths?: string[] | null
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      get_my_couple_id: {
        Args: Record<string, never>
        Returns: string | null
      }
      join_couple_by_code: {
        Args: { code: string }
        Returns: string
      }
    }
  }
}
