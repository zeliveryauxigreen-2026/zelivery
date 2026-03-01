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
          client_name: string;
          client_phone: string;
          deliverer_id: string | null;
          origin: string;
          origin_lat: number;
          origin_lng: number;
          destination: string;
          dest_lat: number;
          dest_lng: number;
          cargo_type: string;
          cargo_description: string | null;
          distance_km: number;
          duration_min: number;
          route_polyline: string;
          status: 'pending' | 'accepted' | 'collected' | 'in_transit' | 'delivered' | 'cancelled' | 'completed';
          value: number;
          deliverer_earning: number;
          platform_fee: number;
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
