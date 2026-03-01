import { USE_MAPS_API } from '../config/integrations';

// Estas funções são deprecated — todas as chamadas ao Google Maps
// agora passam pela Edge Function 'google-maps' no Supabase.
// Mantidas apenas para compatibilidade de imports existentes.

export async function placeAutocomplete(_input: string, _sessionToken?: string) {
  if (!USE_MAPS_API) return [];
  return [];
}

export async function placeDetails(_placeId: string, _sessionToken?: string) {
  if (!USE_MAPS_API) return null;
  return null;
}

export async function geocodeAddressGoogle(_address: string) {
  if (!USE_MAPS_API) return null;
  return null;
}

export async function distanceMatrix(_origins: string[], _destinations: string[]) {
  if (!USE_MAPS_API) return null;
  return null;
}