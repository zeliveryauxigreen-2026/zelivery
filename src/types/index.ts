export type UserRole = 'CLIENT' | 'DELIVERER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string;
  avatar?: string;
  approved?: boolean;
  balance?: number;
  createdAt: string;
}

export interface Ride {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  delivererId?: string;
  delivererName?: string;
  delivererPhone?: string;
  origin: string;
  destination: string;
  cargoType: string;
  description?: string;
  distance: number;
  duration: number;
  value: number;
  delivererEarnings: number;
  platformFee: number;
  status: 'pending' | 'accepted' | 'in_transit' | 'delivered' | 'cancelled';
  confirmationCode?: string;
  createdAt: string;
}

export interface PriceBreakdown {
  distance: number;
  duration: number;
  baseFare: number;
  distanceFare: number;
  cargoMultiplier: number;
  subtotal: number;
  platformFee: number;
  delivererEarnings: number;
  totalPrice: number;
}

export type AppView =
  | 'landing'
  | 'login'
  | 'register'
  | 'client-dashboard'
  | 'create-ride'
  | 'ride-tracking'
  | 'deliverer-dashboard'
  | 'admin-dashboard';
