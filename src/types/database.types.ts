export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          role: 'CLIENT' | 'DELIVERER' | 'ADMIN';
          full_name: string;
          phone: string | null;
          approved: boolean | null;
          balance: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      rides: {
        Row: {
          id: string;
          client_id: string;
          deliverer_id: string | null;
          origin: string;
          destination: string;
          cargo_type: string;
          cargo_description: string | null;
          status: 'pending' | 'accepted' | 'in_transit' | 'delivered' | 'cancelled';
          price: number;
          distance_km: number;
          duration_minutes: number;
          platform_fee: number;
          deliverer_earning: number;
          confirmation_code: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['rides']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['rides']['Insert']>;
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          ride_id: string | null;
          type: string;
          amount: number;
          method: string;
          status: string;
          metadata: Record<string, any> | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['payments']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['payments']['Insert']>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}
