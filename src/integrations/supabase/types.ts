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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          balance: number | null
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number | null
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number | null
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      affiliates: {
        Row: {
          commission_rate: number
          created_at: string
          id: string
          is_active: boolean
          referral_code: string
          total_earnings: number
          total_referrals: number
          updated_at: string
          user_id: string
        }
        Insert: {
          commission_rate?: number
          created_at?: string
          id?: string
          is_active?: boolean
          referral_code: string
          total_earnings?: number
          total_referrals?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          id?: string
          is_active?: boolean
          referral_code?: string
          total_earnings?: number
          total_referrals?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_default: boolean | null
          name: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          command_action: string | null
          command_type: string | null
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          command_action?: string | null
          command_type?: string | null
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          command_action?: string | null
          command_type?: string | null
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          color: string | null
          created_at: string
          current_value: number | null
          deadline: string | null
          description: string | null
          id: string
          status: string | null
          target_value: number
          title: string
          unit: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          current_value?: number | null
          deadline?: string | null
          description?: string | null
          id?: string
          status?: string | null
          target_value: number
          title: string
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          current_value?: number | null
          deadline?: string | null
          description?: string | null
          id?: string
          status?: string | null
          target_value?: number
          title?: string
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      habit_logs: {
        Row: {
          count: number | null
          created_at: string
          habit_id: string
          id: string
          logged_at: string
          notes: string | null
          user_id: string
        }
        Insert: {
          count?: number | null
          created_at?: string
          habit_id: string
          id?: string
          logged_at?: string
          notes?: string | null
          user_id: string
        }
        Update: {
          count?: number | null
          created_at?: string
          habit_id?: string
          id?: string
          logged_at?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          frequency: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          target_count: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          frequency?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          target_count?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          frequency?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          target_count?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string
          created_at: string
          id: string
          mood: string | null
          title: string | null
          type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          mood?: string | null
          title?: string | null
          type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          mood?: string | null
          title?: string | null
          type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_notifications_history: {
        Row: {
          body: string
          created_at: string | null
          error_message: string | null
          id: string
          sent_count: number | null
          status: string | null
          store_id: string
          target_audience: string | null
          title: string
        }
        Insert: {
          body: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          sent_count?: number | null
          status?: string | null
          store_id: string
          target_audience?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          sent_count?: number | null
          status?: string | null
          store_id?: string
          target_audience?: string | null
          title?: string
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
          updated_at: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string | null
          device_info: Json | null
          id: string
          platform: string | null
          token: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          id?: string
          platform?: string | null
          token: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          id?: string
          platform?: string | null
          token?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          affiliate_id: string
          commission_amount: number
          created_at: string
          id: string
          paid: boolean
          referred_store_id: string | null
          referred_user_id: string
          status: string
          updated_at: string
        }
        Insert: {
          affiliate_id: string
          commission_amount?: number
          created_at?: string
          id?: string
          paid?: boolean
          referred_store_id?: string | null
          referred_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          affiliate_id?: string
          commission_amount?: number
          created_at?: string
          id?: string
          paid?: boolean
          referred_store_id?: string | null
          referred_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_store_id_fkey"
            columns: ["referred_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_categories: {
        Row: {
          allow_half: boolean
          created_at: string
          emoji: string | null
          id: string
          is_active: boolean
          name: string
          print_role: string | null
          sort_order: number
          store_id: string
        }
        Insert: {
          allow_half?: boolean
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name: string
          print_role?: string | null
          sort_order?: number
          store_id: string
        }
        Update: {
          allow_half?: boolean
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name?: string
          print_role?: string | null
          sort_order?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_categories_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_category_addons: {
        Row: {
          category_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          store_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          store_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_category_addons_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_category_addons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          id: string
          max_uses: number
          min_order: number | null
          store_id: string
          type: string
          updated_at: string
          used_count: number
          valid_from: string
          valid_until: string
          value: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          id?: string
          max_uses?: number
          min_order?: number | null
          store_id: string
          type: string
          updated_at?: string
          used_count?: number
          valid_from?: string
          valid_until: string
          value?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          max_uses?: number
          min_order?: number | null
          store_id?: string
          type?: string
          updated_at?: string
          used_count?: number
          valid_from?: string
          valid_until?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_coupons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_delivery_zones: {
        Row: {
          created_at: string
          estimated_time: string | null
          fee: number
          id: string
          is_active: boolean
          min_order_for_free: number | null
          name: string
          store_id: string
        }
        Insert: {
          created_at?: string
          estimated_time?: string | null
          fee?: number
          id?: string
          is_active?: boolean
          min_order_for_free?: number | null
          name: string
          store_id: string
        }
        Update: {
          created_at?: string
          estimated_time?: string | null
          fee?: number
          id?: string
          is_active?: boolean
          min_order_for_free?: number | null
          name?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_delivery_zones_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_ingredients: {
        Row: {
          cost_per_unit: number | null
          created_at: string
          emoji: string | null
          id: string
          is_active: boolean
          min_stock: number | null
          name: string
          sort_order: number
          stock_quantity: number
          store_id: string
          unit: string
          updated_at: string
        }
        Insert: {
          cost_per_unit?: number | null
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          min_stock?: number | null
          name: string
          sort_order?: number
          stock_quantity?: number
          store_id: string
          unit?: string
          updated_at?: string
        }
        Update: {
          cost_per_unit?: number | null
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          min_stock?: number | null
          name?: string
          sort_order?: number
          stock_quantity?: number
          store_id?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_ingredients_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_lunch_options: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          store_id: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_lunch_options_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_lunch_product_options: {
        Row: {
          option_id: string
          product_id: string
        }
        Insert: {
          option_id: string
          product_id: string
        }
        Update: {
          option_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_lunch_product_options_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "store_lunch_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_lunch_product_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_lunch_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_lunch_products: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          sort_order: number
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_lunch_products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_lunch_settings: {
        Row: {
          category: string
          created_at: string
          id: string
          max_items: number
          store_id: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          max_items?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          max_items?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_lunch_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_motoboys: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          license_plate: string | null
          name: string
          phone: string
          store_id: string
          vehicle: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          license_plate?: string | null
          name: string
          phone: string
          store_id: string
          vehicle?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          license_plate?: string | null
          name?: string
          phone?: string
          store_id?: string
          vehicle?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_motoboys_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_name: string
          customer_phone: string | null
          delivery_fee: number
          discount: number
          id: string
          items: Json
          motoboy_id: string | null
          notes: string | null
          order_number: number
          origin: string
          payment_method: string | null
          status: string
          store_id: string
          subtotal: number
          table_id: string | null
          total: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_fee?: number
          discount?: number
          id?: string
          items?: Json
          motoboy_id?: string | null
          notes?: string | null
          order_number?: number
          origin?: string
          payment_method?: string | null
          status?: string
          store_id: string
          subtotal?: number
          table_id?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_fee?: number
          discount?: number
          id?: string
          items?: Json
          motoboy_id?: string | null
          notes?: string | null
          order_number?: number
          origin?: string
          payment_method?: string | null
          status?: string
          store_id?: string
          subtotal?: number
          table_id?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_motoboy_id_fkey"
            columns: ["motoboy_id"]
            isOneToOne: false
            referencedRelation: "store_motoboys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "store_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      store_payment_methods: {
        Row: {
          created_at: string
          enabled: boolean
          fee: number
          icon: string
          id: string
          method: string
          name: string
          sort_order: number
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          fee?: number
          icon?: string
          id?: string
          method: string
          name: string
          sort_order?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          fee?: number
          icon?: string
          id?: string
          method?: string
          name?: string
          sort_order?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_payment_methods_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_pizza_size_category_flavors: {
        Row: {
          category_id: string
          created_at: string
          id: string
          max_flavors: number
          size_id: string
          store_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          max_flavors?: number
          size_id: string
          store_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          max_flavors?: number
          size_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_pizza_size_category_flavors_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_pizza_size_category_flavors_size_id_fkey"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "store_pizza_sizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_pizza_size_category_flavors_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_pizza_sizes: {
        Row: {
          category_id: string | null
          created_at: string
          id: string
          is_active: boolean
          max_flavors: number
          name: string
          sort_order: number
          store_id: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          max_flavors?: number
          name: string
          sort_order?: number
          store_id: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          max_flavors?: number
          name?: string
          sort_order?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_pizza_sizes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_pizza_sizes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_printers: {
        Row: {
          auto_cut: boolean
          connection_type: string
          copies: number
          created_at: string
          device_name: string
          host: string | null
          id: string
          is_active: boolean | null
          name: string
          open_drawer: boolean
          paper_width: string | null
          port: number | null
          role: string
          store_id: string
          type: string
          updated_at: string
        }
        Insert: {
          auto_cut?: boolean
          connection_type?: string
          copies?: number
          created_at?: string
          device_name: string
          host?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          open_drawer?: boolean
          paper_width?: string | null
          port?: number | null
          role?: string
          store_id: string
          type?: string
          updated_at?: string
        }
        Update: {
          auto_cut?: boolean
          connection_type?: string
          copies?: number
          created_at?: string
          device_name?: string
          host?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          open_drawer?: boolean
          paper_width?: string | null
          port?: number | null
          role?: string
          store_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_printers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_addons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_charged: boolean
          max_items: number
          name: string
          price: number
          product_id: string
          store_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_charged?: boolean
          max_items?: number
          name: string
          price?: number
          product_id: string
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_charged?: boolean
          max_items?: number
          name?: string
          price?: number
          product_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_addons_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_addons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_prices: {
        Row: {
          created_at: string
          id: string
          price: number
          product_id: string
          size_id: string
          store_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          price?: number
          product_id: string
          size_id: string
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          price?: number
          product_id?: string
          size_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_prices_size_id_fkey"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "store_pizza_sizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_prices_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          price: number
          print_role: string | null
          promotional_tag: string | null
          sort_order: number
          stock_quantity: number | null
          store_id: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          price?: number
          print_role?: string | null
          promotional_tag?: string | null
          sort_order?: number
          stock_quantity?: number | null
          store_id: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price?: number
          print_role?: string | null
          promotional_tag?: string | null
          sort_order?: number
          stock_quantity?: number | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_tables: {
        Row: {
          created_at: string
          current_order_id: string | null
          id: string
          name: string | null
          number: number
          status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_order_id?: string | null
          id?: string
          name?: string | null
          number: number
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_order_id?: string | null
          id?: string
          name?: string | null
          number?: number
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_tables_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          address: string | null
          auto_approve_orders: boolean | null
          auto_print: boolean | null
          banner_url: string | null
          created_at: string
          delivery_active: boolean
          description: string | null
          estimated_prep_time: string | null
          fcm_config: Json | null
          fcm_server_key: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          menu_bg_image: string | null
          menu_border_radius: string
          menu_button_style: string
          menu_color: string
          menu_custom_color: string | null
          menu_font: string
          menu_layout: string
          min_order: number
          name: string
          opening_hours: string | null
          owner_id: string
          phone: string | null
          pickup_active: boolean
          pix_key: string | null
          pix_qrcode_url: string | null
          printer_baud_rate: number | null
          printer_copies: number
          printer_footer: string
          printer_name: string | null
          printer_paper_width: number
          printer_trigger: string | null
          slug: string
          table_call_payment: boolean
          table_call_waiter: boolean
          updated_at: string
        }
        Insert: {
          address?: string | null
          auto_approve_orders?: boolean | null
          auto_print?: boolean | null
          banner_url?: string | null
          created_at?: string
          delivery_active?: boolean
          description?: string | null
          estimated_prep_time?: string | null
          fcm_config?: Json | null
          fcm_server_key?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          menu_bg_image?: string | null
          menu_border_radius?: string
          menu_button_style?: string
          menu_color?: string
          menu_custom_color?: string | null
          menu_font?: string
          menu_layout?: string
          min_order?: number
          name: string
          opening_hours?: string | null
          owner_id: string
          phone?: string | null
          pickup_active?: boolean
          pix_key?: string | null
          pix_qrcode_url?: string | null
          printer_baud_rate?: number | null
          printer_copies?: number
          printer_footer?: string
          printer_name?: string | null
          printer_paper_width?: number
          printer_trigger?: string | null
          slug: string
          table_call_payment?: boolean
          table_call_waiter?: boolean
          updated_at?: string
        }
        Update: {
          address?: string | null
          auto_approve_orders?: boolean | null
          auto_print?: boolean | null
          banner_url?: string | null
          created_at?: string
          delivery_active?: boolean
          description?: string | null
          estimated_prep_time?: string | null
          fcm_config?: Json | null
          fcm_server_key?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          menu_bg_image?: string | null
          menu_border_radius?: string
          menu_button_style?: string
          menu_color?: string
          menu_custom_color?: string | null
          menu_font?: string
          menu_layout?: string
          min_order?: number
          name?: string
          opening_hours?: string | null
          owner_id?: string
          phone?: string | null
          pickup_active?: boolean
          pix_key?: string | null
          pix_qrcode_url?: string | null
          printer_baud_rate?: number | null
          printer_copies?: number
          printer_footer?: string
          printer_name?: string | null
          printer_paper_width?: number
          printer_trigger?: string | null
          slug?: string
          table_call_payment?: boolean
          table_call_waiter?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      table_calls: {
        Row: {
          created_at: string
          id: string
          status: string
          store_id: string
          table_id: string
          table_number: number
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          status?: string
          store_id: string
          table_id: string
          table_number: number
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          store_id?: string
          table_id?: string
          table_number?: number
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_calls_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_calls_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "store_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string | null
          status: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          created_at: string
          date: string
          description: string
          id: string
          is_recurring: boolean | null
          notes: string | null
          recurring_day: number | null
          status: string | null
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id?: string | null
          created_at?: string
          date?: string
          description: string
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurring_day?: number | null
          status?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          created_at?: string
          date?: string
          description?: string
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurring_day?: number | null
          status?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_users: {
        Row: {
          created_at: string
          id: string
          is_verified: boolean | null
          phone_number: string
          updated_at: string
          user_id: string
          verification_code: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_verified?: boolean | null
          phone_number: string
          updated_at?: string
          user_id: string
          verification_code?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_verified?: boolean | null
          phone_number?: string
          updated_at?: string
          user_id?: string
          verification_code?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_store_owner: { Args: { p_store_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
