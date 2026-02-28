import type { Ride } from '../types';

/**
 * Converte Ride (TypeScript camelCase) para objeto com snake_case para Supabase
 */
export function rideToDatabase(ride: Ride) {
  return {
    id: ride.id,
    client_id: ride.clientId,
    deliverer_id: ride.delivererId || null,
    origin: ride.origin,
    origin_lat: ride.originLat || null,
    origin_lng: ride.originLng || null,
    destination: ride.destination,
    dest_lat: ride.destLat || null,
    dest_lng: ride.destLng || null,
    cargo_type: ride.cargoType,
    cargo_description: ride.description || null,
    status: ride.status,
    distance: ride.distance,
    duration: ride.duration,
    value: ride.value,
    deliverer_earnings: ride.delivererEarnings,
    platform_fee: ride.platformFee,
    confirmation_code: ride.confirmationCode || null,
    created_at: ride.createdAt,
    updated_at: ride.updatedAt || new Date().toISOString(),
  };
}

/**
 * Converte objeto do Supabase (snake_case) para Ride (TypeScript camelCase)
 */
export function rideFromDatabase(row: any): Ride {
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: row.client_name || '',
    clientPhone: row.client_phone || '',
    delivererId: row.deliverer_id,
    delivererName: row.deliverer_name,
    delivererPhone: row.deliverer_phone,
    origin: row.origin,
    destination: row.destination,
    originLat: row.origin_lat,
    originLng: row.origin_lng,
    destLat: row.dest_lat,
    destLng: row.dest_lng,
    cargoType: row.cargo_type,
    description: row.cargo_description,
    distance: row.distance,
    duration: row.duration,
    value: row.value,
    delivererEarnings: row.deliverer_earnings,
    platformFee: row.platform_fee,
    status: row.status,
    confirmationCode: row.confirmation_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    delivererLocations: [],
  };
}
