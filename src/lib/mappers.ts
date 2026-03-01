
import type { Ride } from '../types';

/** Ride (camelCase) → linha do Supabase (snake_case) para INSERT/UPDATE */
export function rideToDatabase(ride: Partial<Ride>) {
  return {
    client_id:        ride.clientId,
    client_name:      ride.clientName,
    client_phone:     ride.clientPhone,
    deliverer_id:     ride.delivererId     ?? null,
    deliverer_name:   ride.delivererName   ?? null,
    deliverer_phone:  ride.delivererPhone  ?? null,
    origin:           ride.origin,
    origin_lat:       ride.originLat       ?? null,
    origin_lng:       ride.originLng       ?? null,
    destination:      ride.destination,
    dest_lat:         ride.destLat         ?? null,
    dest_lng:         ride.destLng         ?? null,
    cargo_type:       ride.cargoType,
    cargo_description: ride.description    ?? null,
    status:           ride.status,
    distance_km:      ride.distance,       // banco usa distance_km
    duration_min:     ride.duration,       // banco usa duration_min
    value:            ride.value,
    deliverer_earning: ride.delivererEarnings, // banco usa singular (sem 's')
    platform_fee:     ride.platformFee,
    confirmation_code: ride.confirmationCode ?? null,
  };
}

/** Linha do Supabase (snake_case) → Ride (camelCase) */
export function rideFromDatabase(row: any): Ride {
  return {
    id:               row.id,
    clientId:         row.client_id,
    clientName:       row.client_name      ?? '',
    clientPhone:      row.client_phone     ?? '',
    delivererId:      row.deliverer_id     ?? undefined,
    delivererName:    row.deliverer_name   ?? undefined,
    delivererPhone:   row.deliverer_phone  ?? undefined,
    origin:           row.origin,
    destination:      row.destination,
    originLat:        row.origin_lat       ?? undefined,
    originLng:        row.origin_lng       ?? undefined,
    destLat:          row.dest_lat         ?? undefined,
    destLng:          row.dest_lng         ?? undefined,
    cargoType:        row.cargo_type,
    description:      row.cargo_description ?? undefined,
    distance:         row.distance_km      ?? 0,
    duration:         row.duration_min     ?? 0,
    value:            row.value            ?? 0,
    delivererEarnings: row.deliverer_earning ?? 0,
    platformFee:      row.platform_fee     ?? 0,
    status:           row.status,
    confirmationCode: row.confirmation_code ?? undefined,
    createdAt:        row.created_at,
    updatedAt:        row.updated_at       ?? undefined,
  };
}