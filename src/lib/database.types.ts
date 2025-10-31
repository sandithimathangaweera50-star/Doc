export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      role_levels: {
        Row: {
          id: string
          level_number: number
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          level_number: number
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          level_number?: number
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      permissions: {
        Row: {
          id: string
          name: string
          description: string | null
          category: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          category?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          category?: string
          created_at?: string
        }
      }
      roles: {
        Row: {
          id: string
          name: string
          description: string | null
          level_id: string | null
          is_system_role: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          level_id?: string | null
          is_system_role?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          level_id?: string | null
          is_system_role?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      role_permissions: {
        Row: {
          id: string
          role_id: string
          permission_id: string
          created_at: string
        }
        Insert: {
          id?: string
          role_id: string
          permission_id: string
          created_at?: string
        }
        Update: {
          id?: string
          role_id?: string
          permission_id?: string
          created_at?: string
        }
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role_id: string
          assigned_by: string | null
          assigned_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role_id: string
          assigned_by?: string | null
          assigned_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role_id?: string
          assigned_by?: string | null
          assigned_at?: string
        }
      }
      user_profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          status: string
          last_login: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          status?: string
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          status?: string
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          user_id: string | null
          action: string
          resource_type: string | null
          resource_id: string | null
          details: Json | null
          ip_address: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          action: string
          resource_type?: string | null
          resource_id?: string | null
          details?: Json | null
          ip_address?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          action?: string
          resource_type?: string | null
          resource_id?: string | null
          details?: Json | null
          ip_address?: string | null
          created_at?: string
        }
      }
      content_categories: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_zones: {
        Row: {
          id: string
          content_id: string
          zone_id: string
          created_at: string
        }
        Insert: {
          id?: string
          content_id: string
          zone_id: string
          created_at?: string
        }
        Update: {
          id?: string
          content_id?: string
          zone_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_zones_content_id_fkey"
            columns: ["content_id"]
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_zones_zone_id_fkey"
            columns: ["zone_id"]
            referencedRelation: "zones"
            referencedColumns: ["id"]
          }
        ]
      }
      content_items: {
        Row: {
          id: string
          title: string
          description: string | null
          content_text: string | null
          content_url: string | null
          type: 'document' | 'video' | 'article' | 'report' | 'image' | 'link' | 'other'
          category_id: string | null
          zone_id: string | null
          required_level: number
          featured: boolean
          status: 'draft' | 'published' | 'archived'
          tags: string[] | null
          estimated_read_time: number | null
          file_size: number | null
          mime_type: string | null
          file_data: Buffer | null
          file_name: string | null
          file_type: string | null
          blacklisted: boolean
          blacklisted_by: string | null
          blacklisted_at: string | null
          blacklist_reason: string | null
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          content_text?: string | null
          content_url?: string | null
          type: 'document' | 'video' | 'article' | 'report' | 'image' | 'link' | 'other'
          category_id?: string | null
          zone_id?: string | null
          required_level?: number
          featured?: boolean
          status?: 'draft' | 'published' | 'archived'
          tags?: string[] | null
          estimated_read_time?: number | null
          file_size?: number | null
          mime_type?: string | null
          file_data?: Buffer | null
          file_name?: string | null
          file_type?: string | null
          blacklisted?: boolean
          blacklisted_by?: string | null
          blacklisted_at?: string | null
          blacklist_reason?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          content_text?: string | null
          content_url?: string | null
          type?: 'document' | 'video' | 'article' | 'report' | 'image' | 'link' | 'other'
          category_id?: string | null
          zone_id?: string | null
          required_level?: number
          featured?: boolean
          status?: 'draft' | 'published' | 'archived'
          tags?: string[] | null
          estimated_read_time?: number | null
          file_size?: number | null
          mime_type?: string | null
          blacklisted?: boolean
          blacklisted_by?: string | null
          blacklisted_at?: string | null
          blacklist_reason?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      content_views: {
        Row: {
          id: string
          content_id: string
          user_id: string
          viewed_at: string
        }
        Insert: {
          id?: string
          content_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          id?: string
          content_id?: string
          user_id?: string
          viewed_at?: string
        }
      }
      zones: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      user_zones: {
        Row: {
          id: string
          user_id: string
          zone_id: string
          assigned_at: string
        }
        Insert: {
          id?: string
          user_id: string
          zone_id: string
          assigned_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          zone_id?: string
          assigned_at?: string
        }
      }
    }
    Views: {}
    Functions: {
      get_user_permissions: {
        Args: { user_uuid: string }
        Returns: { permission_name: string }[]
      }
      get_user_level: {
        Args: { user_uuid: string }
        Returns: number
      }
      check_permission: {
        Args: { user_uuid: string; permission_name: string }
        Returns: boolean
      }
    }
    Enums: {}
  }
}
