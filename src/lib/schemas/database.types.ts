export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          category: string
          code: string
          cosmetic_reward_id: string | null
          created_at: string
          description: string
          id: string
          is_active: boolean
          metric_type: string
          reward_coins: number
          reward_xp: number
          sort_order: number
          target_value: number
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          code: string
          cosmetic_reward_id?: string | null
          created_at?: string
          description: string
          id: string
          is_active?: boolean
          metric_type: string
          reward_coins?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title: string
        }
        Update: {
          category?: string
          code?: string
          cosmetic_reward_id?: string | null
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          metric_type?: string
          reward_coins?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ai_feature_entitlements: {
        Row: {
          created_at: string
          feature_key: string
          is_enabled: boolean
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature_key: string
          is_enabled?: boolean
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          feature_key?: string
          is_enabled?: boolean
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          id: string
          role: string
          tool_calls: Json | null
          tool_results: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          tool_calls?: Json | null
          tool_results?: Json | null
          user_id: string
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          tool_calls?: Json | null
          tool_results?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      app_updates: {
        Row: {
          category: Database["public"]["Enums"]["app_update_category"]
          content: string
          created_at: string
          id: string
          image_url: string | null
          is_published: boolean
          published_at: string | null
          title: string
          updated_at: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["app_update_category"]
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["app_update_category"]
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string | null
          version?: string | null
        }
        Relationships: []
      }
      billing_transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          error_message: string | null
          gateway: string
          gateway_payment_id: string | null
          id: string
          is_recurring: boolean
          metadata: Json | null
          payment_method: string | null
          status: string
          tier: Database["public"]["Enums"]["subscription_tier"] | null
          title: string
          transaction_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          error_message?: string | null
          gateway?: string
          gateway_payment_id?: string | null
          id?: string
          is_recurring?: boolean
          metadata?: Json | null
          payment_method?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"] | null
          title: string
          transaction_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          error_message?: string | null
          gateway?: string
          gateway_payment_id?: string | null
          id?: string
          is_recurring?: boolean
          metadata?: Json | null
          payment_method?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"] | null
          title?: string
          transaction_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      checkout_sessions: {
        Row: {
          created_at: string
          expires_at: string
          external_sub_id: string | null
          gateway: string
          id: string
          normal_price: number | null
          offer_applied: boolean | null
          plan_id: string | null
          status: string
          tier: Database["public"]["Enums"]["subscription_tier"] | null
          trial_days_applied: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          external_sub_id?: string | null
          gateway: string
          id?: string
          normal_price?: number | null
          offer_applied?: boolean | null
          plan_id?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"] | null
          trial_days_applied?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          external_sub_id?: string | null
          gateway?: string
          id?: string
          normal_price?: number | null
          offer_applied?: boolean | null
          plan_id?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"] | null
          trial_days_applied?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkout_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      coin_operation_requests: {
        Row: {
          created_at: string
          idempotency_key: string
          operation_type: string
          result: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          idempotency_key: string
          operation_type: string
          result?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          idempotency_key?: string
          operation_type?: string
          result?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string
          id: string
          idempotency_key: string | null
          metadata: NonNullable<Json>
          reference_id: string | null
          reference_type: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          description: string
          id?: string
          idempotency_key?: string | null
          metadata?: NonNullable<Json>
          reference_id?: string | null
          reference_type?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string
          id?: string
          idempotency_key?: string | null
          metadata?: NonNullable<Json>
          reference_id?: string | null
          reference_type?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      cosmetics: {
        Row: {
          asset_manifest: NonNullable<Json>
          code: string
          coins_price: number
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_for_sale: boolean
          localized_description: Json | null
          localized_name: Json | null
          min_level: number
          name: string
          rarity: string
          slot: string | null
          sort_order: number
          status: string
          tier_required: string | null
          type: string
          visual_manifest: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          asset_manifest?: NonNullable<Json>
          code: string
          coins_price?: number
          created_at?: string
          description: string
          id: string
          is_active?: boolean
          is_for_sale?: boolean
          localized_description?: Json | null
          localized_name?: Json | null
          min_level?: number
          name: string
          rarity?: string
          slot?: string | null
          sort_order?: number
          status?: string
          tier_required?: string | null
          type: string
          visual_manifest?: NonNullable<Json>
        }
        Update: {
          asset_manifest?: NonNullable<Json>
          code?: string
          coins_price?: number
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_for_sale?: boolean
          localized_description?: Json | null
          localized_name?: Json | null
          min_level?: number
          name?: string
          rarity?: string
          slot?: string | null
          sort_order?: number
          status?: string
          tier_required?: string | null
          type?: string
          visual_manifest?: NonNullable<Json>
        }
        Relationships: []
      }
      feature_limits: {
        Row: {
          created_at: string
          description: string | null
          feature_key: string
          id: string
          monthly_limit: number
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          feature_key: string
          id?: string
          monthly_limit?: number
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          feature_key?: string
          id?: string
          monthly_limit?: number
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      level_cosmetics: {
        Row: {
          cosmetic_id: string
          created_at: string
          id: string
          level: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          cosmetic_id: string
          created_at?: string
          id?: string
          level: number
          sort_order?: number
        }
        Update: {
          cosmetic_id?: string
          created_at?: string
          id?: string
          level?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "level_cosmetics_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "level_cosmetics_level_fkey"
            columns: ["level"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["level"]
          },
        ]
      }
      levels: {
        Row: {
          accent_color: string
          badge_color: string
          created_at: string
          description: string
          icon_name: string
          level: number
          max_xp: number
          min_xp: number
          reward_coins: number
          reward_cosmetic_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          badge_color?: string
          created_at?: string
          description?: string
          icon_name?: string
          level: number
          max_xp: number
          min_xp: number
          reward_coins?: number
          reward_cosmetic_id?: string | null
          title: string
        }
        Update: {
          accent_color?: string
          badge_color?: string
          created_at?: string
          description?: string
          icon_name?: string
          level?: number
          max_xp?: number
          min_xp?: number
          reward_coins?: number
          reward_cosmetic_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "levels_reward_cosmetic_id_fkey"
            columns: ["reward_cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      list_folders: {
        Row: {
          created_at: string
          folder_color: string | null
          folder_description: string | null
          folder_id: string
          folder_name: string
          index: number
          pinned: boolean
          rank: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          folder_color?: string | null
          folder_description?: string | null
          folder_id?: string
          folder_name: string
          index?: number
          pinned?: boolean
          rank?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          folder_color?: string | null
          folder_description?: string | null
          folder_id?: string
          folder_name?: string
          index?: number
          pinned?: boolean
          rank?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_folders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      list_invitations: {
        Row: {
          created_at: string
          expires_at: string | null
          invitation_id: string
          invited_user_id: string
          inviter_user_id: string
          list_id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["status_shared_types"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          invitation_id?: string
          invited_user_id: string
          inviter_user_id: string
          list_id: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["status_shared_types"]
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          invitation_id?: string
          invited_user_id?: string
          inviter_user_id?: string
          list_id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["status_shared_types"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "list_invitations_invited_user_id_fkey"
            columns: ["invited_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "list_invitations_inviter_user_fkey"
            columns: ["inviter_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "list_invitations_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["list_id"]
          },
        ]
      }
      list_invite_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          list_id: string
          max_uses: number | null
          role: Database["public"]["Enums"]["roles_types"]
          token: string
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          list_id: string
          max_uses?: number | null
          role?: Database["public"]["Enums"]["roles_types"]
          token: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          list_id?: string
          max_uses?: number | null
          role?: Database["public"]["Enums"]["roles_types"]
          token?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "list_invite_links_list_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["list_id"]
          },
          {
            foreignKeyName: "list_invite_links_user_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      list_memberships: {
        Row: {
          folder: string | null
          index: number
          list_id: string
          pinned: boolean
          rank: string | null
          role: Database["public"]["Enums"]["roles_types"]
          shared_by: string | null
          shared_since: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          folder?: string | null
          index?: number
          list_id: string
          pinned?: boolean
          rank?: string | null
          role?: Database["public"]["Enums"]["roles_types"]
          shared_by?: string | null
          shared_since?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          folder?: string | null
          index?: number
          list_id?: string
          pinned?: boolean
          rank?: string | null
          role?: Database["public"]["Enums"]["roles_types"]
          shared_by?: string | null
          shared_since?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_memberships_folder_fkey"
            columns: ["folder"]
            isOneToOne: false
            referencedRelation: "list_folders"
            referencedColumns: ["folder_id"]
          },
          {
            foreignKeyName: "list_memberships_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["list_id"]
          },
          {
            foreignKeyName: "list_memberships_shared_by_fkey"
            columns: ["shared_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "list_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lists: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string | null
          is_shared: boolean
          list_id: string
          list_name: string
          non_owner_count: number
          owner_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          is_shared?: boolean
          list_id?: string
          list_name: string
          non_owner_count?: number
          owner_id?: string
          updated_at?: string | null
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          is_shared?: boolean
          list_id?: string
          list_name?: string
          non_owner_count?: number
          owner_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lists_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notification_dispatches: {
        Row: {
          dedup_key: string
          dispatched_at: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dedup_key: string
          dispatched_at?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          dedup_key?: string
          dispatched_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_dispatches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          content: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_global: boolean
          metadata: Json | null
          target_user_id: string | null
          title: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_global?: boolean
          metadata?: Json | null
          target_user_id?: string | null
          title?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_global?: boolean
          metadata?: Json | null
          target_user_id?: string | null
          title?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      predefined_widgets: {
        Row: {
          category: string
          component_key: string
          created_at: string
          default_layout_lg: Json | null
          default_layout_md: Json | null
          default_layout_xs: Json | null
          description: string | null
          id: string
          is_active: boolean
          is_default: boolean
          is_resizable: boolean
          localized_description: Json | null
          localized_name: Json | null
          name: string
          sort_order: number
          tier_required: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          component_key: string
          created_at?: string
          default_layout_lg?: Json | null
          default_layout_md?: Json | null
          default_layout_xs?: Json | null
          description?: string | null
          id: string
          is_active?: boolean
          is_default?: boolean
          is_resizable?: boolean
          localized_description?: Json | null
          localized_name?: Json | null
          name: string
          sort_order?: number
          tier_required?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Update: {
          category?: string
          component_key?: string
          created_at?: string
          default_layout_lg?: Json | null
          default_layout_md?: Json | null
          default_layout_xs?: Json | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          is_resizable?: boolean
          localized_description?: Json | null
          localized_name?: Json | null
          name?: string
          sort_order?: number
          tier_required?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      promotion_benefits: {
        Row: {
          benefit_type: string
          created_at: string
          id: string
          payload: NonNullable<Json>
          promotion_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          benefit_type: string
          created_at?: string
          id?: string
          payload: NonNullable<Json>
          promotion_id: string
          sort_order?: number
        }
        Update: {
          benefit_type?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          promotion_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "promotion_benefits_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_redemptions: {
        Row: {
          benefits_snapshot: NonNullable<Json>
          id: string
          idempotency_key: string
          promotion_id: string
          redeemed_at: string
          result: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          benefits_snapshot: NonNullable<Json>
          id?: string
          idempotency_key: string
          promotion_id: string
          redeemed_at?: string
          result: NonNullable<Json>
          user_id: string
        }
        Update: {
          benefits_snapshot?: NonNullable<Json>
          id?: string
          idempotency_key?: string
          promotion_id?: string
          redeemed_at?: string
          result?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_redemptions_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          code: string
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          starts_at: string | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          starts_at?: string | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          starts_at?: string | null
          used_count?: number
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      settings: {
        Row: {
          description: string | null
          setting: string
          value: number
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          setting?: string
          value: number
        }
        Update: {
          description?: string | null
          setting?: string
          value?: number
        }
        Relationships: []
      }
      shop_ai_credit_packs: {
        Row: {
          bonus_amount: number | null
          code: string
          coins_price: number
          created_at: string
          credits_amount: number
          id: string
          is_active: boolean
          is_available: boolean
          name: NonNullable<Json>
          sort_order: number
          tag: Json | null
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number | null
          code: string
          coins_price: number
          created_at?: string
          credits_amount: number
          id?: string
          is_active?: boolean
          is_available?: boolean
          name: NonNullable<Json>
          sort_order?: number
          tag?: Json | null
        }
        Update: {
          bonus_amount?: number | null
          code?: string
          coins_price?: number
          created_at?: string
          credits_amount?: number
          id?: string
          is_active?: boolean
          is_available?: boolean
          name?: NonNullable<Json>
          sort_order?: number
          tag?: Json | null
        }
        Relationships: []
      }
      shop_coin_packs: {
        Row: {
          bonus_amount: number | null
          code: string
          coins_amount: number
          created_at: string
          id: string
          is_active: boolean
          is_available: boolean
          name: NonNullable<Json>
          regional_prices: Json | null
          sort_order: number
          tag: Json | null
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number | null
          code: string
          coins_amount: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_available?: boolean
          name: NonNullable<Json>
          regional_prices?: Json | null
          sort_order?: number
          tag?: Json | null
        }
        Update: {
          bonus_amount?: number | null
          code?: string
          coins_amount?: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_available?: boolean
          name?: NonNullable<Json>
          regional_prices?: Json | null
          sort_order?: number
          tag?: Json | null
        }
        Relationships: []
      }
      shop_promotional_banners: {
        Row: {
          action_payload: string | null
          action_type: string | null
          code: string
          created_at: string
          end_date: string | null
          eyebrow: Json | null
          id: string
          image_url: string | null
          is_active: boolean
          link_url: string | null
          sort_order: number
          start_date: string | null
          subtitle: NonNullable<Json>
          target_countries: string[] | null
          target_languages: string[] | null
          title: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action_payload?: string | null
          action_type?: string | null
          code: string
          created_at?: string
          end_date?: string | null
          eyebrow?: Json | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          start_date?: string | null
          subtitle?: NonNullable<Json>
          target_countries?: string[] | null
          target_languages?: string[] | null
          title?: NonNullable<Json>
        }
        Update: {
          action_payload?: string | null
          action_type?: string | null
          code?: string
          created_at?: string
          end_date?: string | null
          eyebrow?: Json | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          start_date?: string | null
          subtitle?: NonNullable<Json>
          target_countries?: string[] | null
          target_languages?: string[] | null
          title?: NonNullable<Json>
        }
        Relationships: []
      }
      streak_history: {
        Row: {
          created_at: string
          event_date: string
          event_type: Database["public"]["Enums"]["streak_event_type"]
          free_protectors_used: number
          id: string
          purchased_protectors_used: number
          streak_after: number
          streak_before: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date: string
          event_type: Database["public"]["Enums"]["streak_event_type"]
          free_protectors_used?: number
          id?: string
          purchased_protectors_used?: number
          streak_after?: number
          streak_before?: number
          user_id: string
        }
        Update: {
          created_at?: string
          event_date?: string
          event_type?: Database["public"]["Enums"]["streak_event_type"]
          free_protectors_used?: number
          id?: string
          purchased_protectors_used?: number
          streak_after?: number
          streak_before?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      streak_shop_packages: {
        Row: {
          badge: string | null
          code: string
          coins_price: number
          created_at: string
          id: string
          is_active: boolean
          name: string
          protectors_count: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          code: string
          coins_price: number
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          protectors_count: number
          sort_order?: number
        }
        Update: {
          badge?: string | null
          code?: string
          coins_price?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          protectors_count?: number
          sort_order?: number
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          discount_percentage: number | null
          features: string[] | null
          id: string
          is_active: boolean
          mp_plan_id: string | null
          mp_reason: string
          name: string
          regional_prices: Json | null
          sort_order: number
          tier: Database["public"]["Enums"]["subscription_tier"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_percentage?: number | null
          features?: string[] | null
          id?: string
          is_active?: boolean
          mp_plan_id?: string | null
          mp_reason: string
          name: string
          regional_prices?: Json | null
          sort_order?: number
          tier: Database["public"]["Enums"]["subscription_tier"]
        }
        Update: {
          created_at?: string
          discount_percentage?: number | null
          features?: string[] | null
          id?: string
          is_active?: boolean
          mp_plan_id?: string | null
          mp_reason?: string
          name?: string
          regional_prices?: Json | null
          sort_order?: number
          tier?: Database["public"]["Enums"]["subscription_tier"]
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          customer_id: string | null
          gateway: string
          id: string
          idempotency_key: string | null
          next_billing_amount: number | null
          phase_ends_at: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          subscription_id: string | null
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id?: string | null
          gateway?: string
          id?: string
          idempotency_key?: string | null
          next_billing_amount?: number | null
          phase_ends_at?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          subscription_id?: string | null
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id?: string | null
          gateway?: string
          id?: string
          idempotency_key?: string | null
          next_billing_amount?: number | null
          phase_ends_at?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          subscription_id?: string | null
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          index: number
          list_id: string
          rank: string | null
          target_date: string | null
          task_content: string
          task_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          index?: number
          list_id: string
          rank?: string | null
          target_date?: string | null
          task_content: string
          task_id?: string
          updated_at?: string | null
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          index?: number
          list_id?: string
          rank?: string | null
          target_date?: string | null
          task_content?: string
          task_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tasks_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["list_id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          claimed_at: string | null
          completed_at: string | null
          current_progress: number
          id: string
          is_claimed: boolean
          is_completed: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          claimed_at?: string | null
          completed_at?: string | null
          current_progress?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          claimed_at?: string | null
          completed_at?: string | null
          current_progress?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_cosmetic_loadout: {
        Row: {
          cosmetic_id: string | null
          slot: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id?: string | null
          slot: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cosmetic_id?: string | null
          slot?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cosmetic_loadout_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      user_cosmetics: {
        Row: {
          cosmetic_id: string
          id: string
          metadata: NonNullable<Json>
          source_reference: string | null
          source_type: string
          unlocked_at: string
          unlocked_via: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id: string
          id?: string
          metadata?: NonNullable<Json>
          source_reference?: string | null
          source_type: string
          unlocked_at?: string
          unlocked_via?: string
          user_id: string
        }
        Update: {
          cosmetic_id?: string
          id?: string
          metadata?: NonNullable<Json>
          source_reference?: string | null
          source_type?: string
          unlocked_at?: string
          unlocked_via?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cosmetics_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_cosmetics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_feature_usage: {
        Row: {
          created_at: string
          feature_key: string
          id: string
          period_end: string
          period_start: string
          updated_at: string
          used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature_key: string
          id?: string
          period_end: string
          period_start?: string
          updated_at?: string
          used?: number
          user_id: string
        }
        Update: {
          created_at?: string
          feature_key?: string
          id?: string
          period_end?: string
          period_start?: string
          updated_at?: string
          used?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_feature_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          created_at: string
          deleted: boolean | null
          deleted_at: string | null
          notification_id: string
          read: boolean | null
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted?: boolean | null
          deleted_at?: string | null
          notification_id: string
          read?: boolean | null
          read_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          deleted?: boolean | null
          deleted_at?: string | null
          notification_id?: string
          read?: boolean | null
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_onboarding_surveys: {
        Row: {
          created_at: string | null
          goal: string | null
          referral: string | null
          referral_detail: string | null
          role: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          goal?: string | null
          referral?: string | null
          referral_detail?: string | null
          role?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          goal?: string | null
          referral?: string | null
          referral_detail?: string | null
          role?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_private: {
        Row: {
          alino_coins: number
          country_code: string | null
          created_at: string
          extra_ai_credits: number
          initial_guide_show: boolean
          onboarding_completed: boolean
          preferences: Json | null
          updated_at: string | null
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          alino_coins?: number
          country_code?: string | null
          created_at?: string
          extra_ai_credits?: number
          initial_guide_show?: boolean
          onboarding_completed?: boolean
          preferences?: Json | null
          updated_at?: string | null
          user_id?: string
          xp?: number
        }
        Update: {
          alino_coins?: number
          country_code?: string | null
          created_at?: string
          extra_ai_credits?: number
          initial_guide_show?: boolean
          onboarding_completed?: boolean
          preferences?: Json | null
          updated_at?: string | null
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_referral_claims: {
        Row: {
          claimed_at: string
          id: string
          milestone_number: number
          referrals_consumed: number
          reward_days: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          milestone_number: number
          referrals_consumed: number
          reward_days: number
          user_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          milestone_number?: number
          referrals_consumed?: number
          reward_days?: number
          user_id?: string
        }
        Relationships: []
      }
      user_referrals: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          referral_code: string
          referred_id: string
          referred_rewarded: boolean
          referrer_id: string
          referrer_rewarded: boolean
          reward_amount: number
          reward_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          referral_code: string
          referred_id: string
          referred_rewarded?: boolean
          referrer_id: string
          referrer_rewarded?: boolean
          reward_amount?: number
          reward_type?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          referral_code?: string
          referred_id?: string
          referred_rewarded?: boolean
          referrer_id?: string
          referrer_rewarded?: boolean
          reward_amount?: number
          reward_type?: string
          status?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          current_streak: number
          free_protectors_used_this_month: number
          last_completion_date: string | null
          last_free_reset_at: string
          max_streak: number
          purchased_protectors_available: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          free_protectors_used_this_month?: number
          last_completion_date?: string | null
          last_free_reset_at?: string
          max_streak?: number
          purchased_protectors_available?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          free_protectors_used_this_month?: number
          last_completion_date?: string | null
          last_free_reset_at?: string
          max_streak?: number
          purchased_protectors_available?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_streaks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_widget_instances: {
        Row: {
          created_at: string
          id: string
          is_installed: boolean
          layout_lg: Json | null
          layout_md: Json | null
          layout_xs: Json | null
          predefined_widget_id: string | null
          updated_at: string
          user_id: string
          user_widget_id: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_installed?: boolean
          layout_lg?: Json | null
          layout_md?: Json | null
          layout_xs?: Json | null
          predefined_widget_id?: string | null
          updated_at?: string
          user_id: string
          user_widget_id?: string | null
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_installed?: boolean
          layout_lg?: Json | null
          layout_md?: Json | null
          layout_xs?: Json | null
          predefined_widget_id?: string | null
          updated_at?: string
          user_id?: string
          user_widget_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_widget_instances_predefined_widget_id_fkey"
            columns: ["predefined_widget_id"]
            isOneToOne: false
            referencedRelation: "predefined_widgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_widget_instances_user_widget_id_fkey"
            columns: ["user_widget_id"]
            isOneToOne: false
            referencedRelation: "user_widgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uwi_user_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_widget_positions: {
        Row: {
          breakpoint: string
          created_at: string
          h: number
          id: string
          instance_id: string
          updated_at: string
          user_id: string
          w: number
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          breakpoint: string
          created_at?: string
          h: number
          id?: string
          instance_id: string
          updated_at?: string
          user_id: string
          w: number
          x: number
          y: number
        }
        Update: {
          breakpoint?: string
          created_at?: string
          h?: number
          id?: string
          instance_id?: string
          updated_at?: string
          user_id?: string
          w?: number
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_widget_positions_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "user_widget_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      user_widgets: {
        Row: {
          config: Json | null
          created_at: string
          id: string
          is_active: boolean
          is_public: boolean
          moderated_at: string | null
          moderated_by: string | null
          moderation_notes: string | null
          moderation_status: Database["public"]["Enums"]["widget_moderation_status"]
          title: string
          updated_at: string
          url: string | null
          user_id: string
          widget_type: Database["public"]["Enums"]["widgets_types"]
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_notes?: string | null
          moderation_status?: Database["public"]["Enums"]["widget_moderation_status"]
          title: string
          updated_at?: string
          url?: string | null
          user_id: string
          widget_type?: Database["public"]["Enums"]["widgets_types"]
        }
        Update: {
          config?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_public?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_notes?: string | null
          moderation_status?: Database["public"]["Enums"]["widget_moderation_status"]
          title?: string
          updated_at?: string
          url?: string | null
          user_id?: string
          widget_type?: Database["public"]["Enums"]["widgets_types"]
        }
        Relationships: [
          {
            foreignKeyName: "user_widgets_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_widgets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      username_history: {
        Row: {
          changed_at: string
          id: string
          new_username: string
          old_username: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          new_username: string
          old_username?: string | null
          user_id?: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_username?: string
          old_username?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usernames_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      users: {
        Row: {
          allow_list_invites: boolean | null
          avatar_url: string | null
          biography: string | null
          created_at: string
          display_name: string
          equipped_frame_id: string | null
          equipped_overlay_id: string | null
          is_private: boolean | null
          level: number
          referral_code: string | null
          show_activity_status: boolean | null
          timezone: string | null
          updated_at: string | null
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          allow_list_invites?: boolean | null
          avatar_url?: string | null
          biography?: string | null
          created_at?: string
          display_name: string
          equipped_frame_id?: string | null
          equipped_overlay_id?: string | null
          is_private?: boolean | null
          level?: number
          referral_code?: string | null
          show_activity_status?: boolean | null
          timezone?: string | null
          updated_at?: string | null
          user_id?: string
          username: string
        }
        Update: {
          allow_list_invites?: boolean | null
          avatar_url?: string | null
          biography?: string | null
          created_at?: string
          display_name?: string
          equipped_frame_id?: string | null
          equipped_overlay_id?: string | null
          is_private?: boolean | null
          level?: number
          referral_code?: string | null
          show_activity_status?: boolean | null
          timezone?: string | null
          updated_at?: string | null
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          created_at: string
          error_message: string | null
          event_id: string
          event_type: string
          gateway: string
          id: string
          payload: Json | null
          processed: boolean
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          event_id: string
          event_type: string
          gateway: string
          id?: string
          payload?: Json | null
          processed?: boolean
          processed_at?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_id?: string
          event_type?: string
          gateway?: string
          id?: string
          payload?: Json | null
          processed?: boolean
          processed_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_offer_phase: {
        Args: {
          p_gateway: string
          p_normal_price: number
          p_phase_days: number
          p_subscription_id: string
        }
        Returns: undefined
      }
      apply_referral_code: { Args: { p_code: string }; Returns: Json }
      assert_user_tier: {
        Args: { p_required_tier: string }
        Returns: undefined
      }
      buy_ai_credits_with_coins: { Args: { p_pack_id: string }; Returns: Json }
      buy_ai_credits_with_coins_v2: {
        Args: { p_idempotency_key: string; p_pack_id: string }
        Returns: Json
      }
      buy_cosmetic: { Args: { p_cosmetic_id: string }; Returns: Json }
      buy_cosmetic_with_coins: {
        Args: { p_cosmetic_id: string }
        Returns: Json
      }
      buy_cosmetic_with_coins_v2: {
        Args: { p_cosmetic_id: string; p_idempotency_key: string }
        Returns: Json
      }
      calculate_level_from_xp: { Args: { p_xp: number }; Returns: number }
      calculate_new_rank: { Args: { owner_id_param: string }; Returns: string }
      cancel_gateway_subscription: {
        Args: {
          p_event_id?: string
          p_gateway: string
          p_subscription_id: string
        }
        Returns: Json
      }
      cancel_list_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      cancel_user_subscription: {
        Args: { p_subscription_id: string }
        Returns: Json
      }
      ch_edit_or_insert_task: { Args: { p_list_id: string }; Returns: boolean }
      ch_is_list_admin: { Args: { p_list_id: string }; Returns: boolean }
      ch_is_list_member: { Args: { p_list_id: string }; Returns: boolean }
      ch_is_list_owner: { Args: { p_list_id: string }; Returns: boolean }
      check_trial_eligibility: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_user_ai_feature_access: {
        Args: { p_feature_key: string }
        Returns: Json
      }
      check_user_trial_eligibility_admin: {
        Args: { p_user_id: string }
        Returns: Json
      }
      check_username_availability: {
        Args: { p_username: string }
        Returns: Json
      }
      claim_achievement_reward: {
        Args: { p_achievement_id: string }
        Returns: Json
      }
      claim_achievement_reward_v2: {
        Args: { p_achievement_id: string; p_idempotency_key: string }
        Returns: Json
      }
      claim_referral_milestone_reward: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compare_ranks: { Args: { rank1: string; rank2: string }; Returns: string }
      complete_checkout_session: {
        Args: { p_external_sub_id: string; p_gateway: string }
        Returns: undefined
      }
      complete_user_onboarding: {
        Args: {
          p_avatar_url?: string
          p_goal?: string
          p_referral?: string
          p_referral_detail?: string
          p_role?: string
          p_username: string
        }
        Returns: Json
      }
      consume_feature_limit: {
        Args: { p_cost?: number; p_feature_key: string }
        Returns: Json
      }
      create_checkout_session: {
        Args: {
          p_external_sub_id?: string
          p_gateway: string
          p_user_id: string
        }
        Returns: string
      }
      create_embedded_widget: {
        Args: { p_config?: Json; p_title: string; p_url: string }
        Returns: Json
      }
      create_list_and_owner_membership:
        | {
            Args: {
              p_color: string
              p_icon: string
              p_index: number
              p_list_id: string
              p_list_name: string
              p_rank: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_color: string
              p_folder?: string
              p_icon: string
              p_index: number
              p_list_id: string
              p_list_name: string
              p_rank: string
            }
            Returns: undefined
          }
      create_list_invitation_by_username: {
        Args: { p_invited_username: string; p_list_id: string }
        Returns: Json
      }
      create_list_invite_link: {
        Args: {
          p_expires_at?: string
          p_list_id: string
          p_max_uses?: number
          p_role?: Database["public"]["Enums"]["roles_types"]
        }
        Returns: Json
      }
      create_list_with_tasks_atomic: {
        Args: {
          p_color?: string
          p_cost?: number
          p_folder?: string
          p_icon?: string
          p_index?: number
          p_list_id: string
          p_list_name: string
          p_rank?: string
          p_tasks?: Json
        }
        Returns: Json
      }
      create_workspace_hierarchy_atomic: {
        Args: { p_cost?: number; p_folders?: Json; p_standalone_lists?: Json }
        Returns: Json
      }
      delete_folder_with_lists: { Args: { p_folder_id: string }; Returns: Json }
      delete_notification: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      duplicate_list: {
        Args: {
          p_index: number
          p_new_list_id: string
          p_new_name?: string
          p_rank: string
          p_source_list_id: string
        }
        Returns: undefined
      }
      equip_cosmetic: {
        Args: { p_cosmetic_id: string; p_type: string }
        Returns: Json
      }
      equip_cosmetic_v2: {
        Args: { p_cosmetic_id: string; p_slot: string }
        Returns: Json
      }
      generate_unique_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_active_shop_banner: {
        Args: { p_country_code?: string; p_language?: string }
        Returns: Json
      }
      get_active_subscription: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_ai_billing_config: { Args: Record<PropertyKey, never>; Returns: Json }
      get_coin_operation_result: {
        Args: { p_idempotency_key: string; p_user_id: string }
        Returns: Json
      }
      get_current_user_full: { Args: Record<PropertyKey, never>; Returns: Json }
      get_dashboard_widgets: {
        Args: Record<PropertyKey, never>
        Returns: {
          instance_id: string
          is_installed: boolean
          layout_lg: Json
          layout_md: Json
          layout_xs: Json
          pw_category: string
          pw_description: string
          pw_is_resizable: boolean
          pw_name: string
          pw_tier_required: Database["public"]["Enums"]["subscription_tier"]
          uw_config: Json
          uw_is_public: boolean
          uw_moderation_status: Database["public"]["Enums"]["widget_moderation_status"]
          uw_title: string
          uw_url: string
          widget_key: string
          widget_source: string
        }[]
      }
      get_feature_usage: { Args: { p_feature_key: string }; Returns: Json }
      get_initial_data: { Args: { p_user_id: string }; Returns: Json }
      get_invite_link_info: { Args: { p_token: string }; Returns: Json }
      get_levels_roadmap: { Args: Record<PropertyKey, never>; Returns: Json }
      get_list_invite_links: {
        Args: { p_list_id: string }
        Returns: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          max_uses: number
          role: string
          token: string
          used_count: number
        }[]
      }
      get_list_members_users: {
        Args: { p_list_id: string }
        Returns: {
          avatar_url: string
          display_name: string
          equipped_frame_id: string
          equipped_overlay_id: string
          level: number
          role: string
          shared_since: string
          user_id: string
          username: string
        }[]
      }
      get_list_pending_invitations: {
        Args: { p_list_id: string }
        Returns: {
          created_at: string
          expires_at: string
          invitation_id: string
          invited_avatar_url: string
          invited_display_name: string
          invited_user_id: string
          invited_username: string
          inviter_avatar_url: string
          inviter_display_name: string
          inviter_user_id: string
          inviter_username: string
          list_id: string
          list_name: string
          status: string
        }[]
      }
      get_my_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          content: string
          created_at: string
          deleted: boolean
          deleted_at: string
          is_global: boolean
          metadata: Json
          notification_id: string
          read: boolean
          read_at: string
          title: string
          type: string
        }[]
      }
      get_my_pending_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          display_name: string
          invitation_id: string
          invited_user_id: string
          inviter_user_id: string
          list_id: string
          list_name: string
          status: Database["public"]["Enums"]["status_shared_types"]
          username: string
        }[]
      }
      get_paginated_sidebar: {
        Args: { p_offset: number; p_page_limit: number; p_user_id: string }
        Returns: {
          item_id: string
          item_rank: string
          item_type: string
          payload: Json
        }[]
      }
      get_setting_int: { Args: { p_setting: string }; Returns: number }
      get_shop_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      get_shop_cosmetics: {
        Args: {
          p_category?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      get_streak_protectors_limit: {
        Args: { p_user_id: string }
        Returns: number
      }
      get_subscription_by_external_id: {
        Args: { p_gateway: string; p_subscription_id: string }
        Returns: Json
      }
      get_upcoming_tasks: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: {
          list_id: string
          target_date: string
          task_content: string
          task_id: string
        }[]
      }
      get_user_achievements_overview: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_user_coins: { Args: { p_user_id: string }; Returns: number }
      get_user_dashboard: {
        Args: { p_user_id: string }
        Returns: {
          completed_tasks: number
          due_today_tasks: Json
          overdue_tasks: number
          pending_tasks: number
          total_tasks: number
          upcoming_tasks: Json
          user_id: string
        }[]
      }
      get_user_profile_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_referral_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_stats: {
        Args: { p_user_id: string }
        Returns: {
          completed_tasks: number
          overdue_tasks: number
          pending_tasks: number
          total_tasks: number
          user_id: string
        }[]
      }
      get_user_streak_data: {
        Args: { p_timezone?: string; p_user_id: string }
        Returns: Json
      }
      get_user_tier: {
        Args: { p_user_id: string }
        Returns: Database["public"]["Enums"]["subscription_tier"]
      }
      get_user_transactions_history: {
        Args: { p_filter?: string; p_limit?: number; p_offset?: number }
        Returns: Json
      }
      get_user_workspace_data: { Args: { p_user_id?: string }; Returns: Json }
      get_users_digest_task_counts: {
        Args: { p_user_ids: string[] }
        Returns: {
          due_today_count: number
          overdue_count: number
          total_pending: number
          user_id: string
        }[]
      }
      get_users_streak_data_batch: {
        Args: { p_user_ids: string[] }
        Returns: {
          current_streak: number
          free_protectors_left: number
          is_active_today: boolean
          last_completion_date: string
          purchased_protectors: number
          timezone: string
          total_protectors: number
          user_id: string
        }[]
      }
      get_weekly_activity: {
        Args: { p_timezone?: string; p_user_id: string }
        Returns: Json
      }
      get_widget_limits: { Args: Record<PropertyKey, never>; Returns: Json }
      get_widgets_catalog_paginated: {
        Args: {
          p_category?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_tier?: string
        }
        Returns: Json
      }
      grant_user_pro_cosmetics: { Args: { p_user_id: string }; Returns: Json }
      increment_rank: { Args: { input_rank: string }; Returns: string }
      install_widget: {
        Args: {
          p_layout_lg?: Json
          p_layout_md?: Json
          p_layout_xs?: Json
          p_predefined_id?: string
          p_user_widget_id?: string
        }
        Returns: Json
      }
      lexorank_gen_next: { Args: { p_rank: string }; Returns: string }
      load_dashboard_full: { Args: Record<PropertyKey, never>; Returns: Json }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      process_gateway_subscription: {
        Args: {
          p_cancel_at_period_end?: boolean
          p_customer_id: string
          p_event_id?: string
          p_gateway: string
          p_period_end: string
          p_period_start: string
          p_status: Database["public"]["Enums"]["subscription_status"]
          p_subscription_id: string
          p_tier: Database["public"]["Enums"]["subscription_tier"]
          p_user_id: string
        }
        Returns: Json
      }
      purchase_streak_package: { Args: { p_package_id: string }; Returns: Json }
      purchase_streak_protectors: {
        Args: { p_package_id: string }
        Returns: Json
      }
      purchase_streak_protectors_v2: {
        Args: { p_idempotency_key: string; p_package_id: string }
        Returns: Json
      }
      record_billing_transaction: {
        Args: {
          p_amount: number
          p_currency?: string
          p_error_message?: string
          p_gateway?: string
          p_gateway_payment_id?: string
          p_is_recurring?: boolean
          p_metadata?: Json
          p_payment_method?: string
          p_status?: string
          p_tier?: Database["public"]["Enums"]["subscription_tier"]
          p_title: string
          p_transaction_type: string
          p_user_id: string
        }
        Returns: string
      }
      redeem_promotion: {
        Args: { p_code: string; p_idempotency_key: string }
        Returns: Json
      }
      redeem_promotion_apply: {
        Args: { p_code: string; p_idempotency_key: string }
        Returns: Json
      }
      register_webhook_event: {
        Args: {
          p_event_id: string
          p_event_type: string
          p_gateway: string
          p_payload: Json
        }
        Returns: boolean
      }
      remove_list_member: {
        Args: { p_list_id: string; p_target_user_id: string }
        Returns: undefined
      }
      revoke_list_invite_link: {
        Args: { p_link_id: string }
        Returns: undefined
      }
      save_widget_layouts: { Args: { p_layouts: Json }; Returns: undefined }
      search_users_input: {
        Args: { p_exclude_user?: string; p_search_term: string }
        Returns: {
          avatar_url: string
          display_name: string
          equipped_frame_id: string
          equipped_overlay_id: string
          level: number
          user_id: string
          username: string
        }[]
      }
      start_premium_trial: {
        Args: { p_tier?: Database["public"]["Enums"]["subscription_tier"] }
        Returns: Json
      }
      sync_dashboard_batch: { Args: { p_operations: Json }; Returns: Json }
      sync_sidebar_batch: { Args: { p_operations: Json }; Returns: Json }
      sync_user_achievements: { Args: { p_user_id: string }; Returns: Json }
      sync_user_level_cosmetics: { Args: { p_user_id: string }; Returns: Json }
      unequip_cosmetic_v2: { Args: { p_slot: string }; Returns: Json }
      uninstall_widget: {
        Args: { p_predefined_id?: string; p_user_widget_id?: string }
        Returns: undefined
      }
      update_list_member_role: {
        Args: {
          p_list_id: string
          p_new_role: string
          p_target_user_id: string
        }
        Returns: undefined
      }
      update_user_profile: {
        Args: {
          p_avatar_url?: string
          p_biography?: string
          p_display_name?: string
          p_username?: string
        }
        Returns: Json
      }
      update_user_streak: { Args: { p_user_id: string }; Returns: Json }
      upsert_widget_instances: {
        Args: { p_instances: Json }
        Returns: undefined
      }
      use_list_invite_link: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      app_update_category:
        | "new_feature"
        | "improvement"
        | "bug_fix"
        | "announcement"
      notification_type: "list_invitation" | "app_update" | "system"
      roles_types: "admin" | "editor" | "reader" | "owner"
      status_shared_types: "pending" | "accepted" | "rejected"
      streak_event_type:
        | "started"
        | "extended"
        | "protected_free"
        | "protected_purchased"
        | "protected_mixed"
        | "lost"
      subscription_status:
        | "active"
        | "canceled"
        | "past_due"
        | "trialing"
        | "incomplete"
      subscription_tier: "free" | "student" | "pro" | "ultra"
      widget_moderation_status:
        | "pending"
        | "approved"
        | "rejected"
        | "auto_approved"
      widgets_types: "predefined" | "embedded"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_update_category: [
        "new_feature",
        "improvement",
        "bug_fix",
        "announcement",
      ],
      notification_type: ["list_invitation", "app_update", "system"],
      roles_types: ["admin", "editor", "reader", "owner"],
      status_shared_types: ["pending", "accepted", "rejected"],
      streak_event_type: [
        "started",
        "extended",
        "protected_free",
        "protected_purchased",
        "protected_mixed",
        "lost",
      ],
      subscription_status: [
        "active",
        "canceled",
        "past_due",
        "trialing",
        "incomplete",
      ],
      subscription_tier: ["free", "student", "pro", "ultra"],
      widget_moderation_status: [
        "pending",
        "approved",
        "rejected",
        "auto_approved",
      ],
      widgets_types: ["predefined", "embedded"],
    },
  },
} as const
