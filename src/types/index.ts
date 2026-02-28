export type UserRole = 'CLIENT' | 'DELIVERER' | 'ADMIN';
export type RideStatus = 'pending' | 'accepted' | 'in_transit' | 'delivered' | 'cancelled' | 'completed';
export type CargoType = 'Pedidos' | 'Documentos' | 'Encomendas' | 'Eletrônicos' | 'Frágil' | 'Perecível' | 'Volumoso' | 'Outros';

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

export interface DelivererLocation {
  lat: number;
  lng: number;
  timestamp: number;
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
  originLat?: number;
  originLng?: number;
  destLat?: number;
  destLng?: number;
  cargoType: string;
  description?: string;
  distance: number;
  duration: number;
  value: number;
  delivererEarnings: number;
  platformFee: number;
  status: RideStatus;
  confirmationCode?: string;
  createdAt: string;
  updatedAt?: string;
  delivererLocations?: DelivererLocation[];
}

export interface PriceBreakdown {
  subtotal: number;
  platformFee: number;
  delivererEarning: number;
  total: number;
  distanceKm: number;
  durationMinutes?: number;
  isEstimate?: boolean;
}

export interface DistanceResult {
  distanceKm: number;
  durationMinutes: number;
  origin: string;
  destination: string;
  isEstimate?: boolean;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface CreateRideData {
  clientId: string;
  clientName: string;
  clientPhone: string;
  origin: string;
  destination: string;
  cargoType: CargoType;
  cargoDescription?: string;
  distance: number;
  duration: number;
  price: number;
}

export interface ClientRegisterData {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone: string;
}

export interface DelivererRegisterData {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone: string;
  cpf: string;
  document: string;
}

export type AppView =
  | 'landing'
  | 'login'
  | 'client-login'
  | 'client-register'
  | 'register'
  | 'client-dashboard'
  | 'create-ride'
  | 'payment'
  | 'ride-tracking'
  | 'deliverer-dashboard'
  | 'available-rides'
  | 'active-delivery'
  | 'earnings'
  | 'profile';
