export type CargoType =
  | 'Pedidos'
  | 'Entrega somente de pedidos'
  | 'Encomendas'
  | 'Outros'
  | 'Comida caseira'
  | 'Remédio'
  | 'Documento'
  | 'Presente'
  | 'Roupa'
  | 'Chave/Objeto pequeno'
  | 'Frágil';

export type RideStatus =
  | 'pending'
  | 'accepted'
  | 'collected'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'completed';

export interface CreateRidePayload {
  client_id: string;
  client_name: string;
  client_phone: string;
  origin: string;
  destination: string;
  origin_lat: number;
  origin_lng: number;
  dest_lat: number;
  dest_lng: number;
  distance_km: number;
  duration_min: number;
  route_polyline: string;
  cargo_type: CargoType;
  cargo_description?: string;
  value: number;
  deliverer_earning: number;
  platform_fee: number;
  confirmation_code: string;
}

export interface Ride extends CreateRidePayload {
  id: string;
  deliverer_id?: string;
  deliverer_name?: string;
  deliverer_phone?: string;
  status: RideStatus;
  accepted_at?: string;
  collected_at?: string;
  delivered_at?: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
}
