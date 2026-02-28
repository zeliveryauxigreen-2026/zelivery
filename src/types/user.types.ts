export type UserRole = 'CLIENT' | 'DELIVERER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  approved: boolean;
  avatar_url?: string;
  cpf?: string;
  address?: string;
  city: string;
  state: string;
  rating_avg: number;
  rating_count: number;
  total_rides: number;
  total_earnings: number;
  wallet_balance: number;
  is_banned: boolean;
  created_at: string;
  updated_at: string;
}
