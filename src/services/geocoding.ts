import { USE_MAPS_API } from '../config/integrations';
import { supabase } from '../lib/supabase';
import * as googleMaps from './googleMaps';

export interface AddressSuggestion {
  display_name: string;
  lat:          string;
  lon:          string;
  place_id:     string;
}

export interface GeocodedAddress {
  lat:              number;
  lng:              number;
  formattedAddress: string;
}

const ARAGUAINA_BBOX = '-48.45,-7.25,-48.05,-6.95';
// ARAGUAINA_BOUNDS removida — nunca foi usada

function withCity(address: string): string {
  const lower = address.toLowerCase();
  return lower.includes('araguaína') || lower.includes('araguaina')
    ? address
    : `${address}, Araguaína, TO`;
}

export async function searchAddress(
  query: string,
  city = 'Araguaína'
): Promise<AddressSuggestion[]> {
  if (query.length < 3) return [];

  try {
    if (USE_MAPS_API) {
      const preds = await googleMaps.placeAutocomplete(query);
      return preds.map((p: any) => ({
        display_name: p.description,
        lat:      '',
        lon:      '',
        place_id: p.place_id,
      }));
    }

    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(`${query}, ${city}, Tocantins, Brasil`)}` +
      `&format=json&addressdetails=1&limit=5&countrycodes=br`;

    const res = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function geocodeAddress(address: string): Promise<GeocodedAddress | null> {
  const query = withCity(address);

  if (USE_MAPS_API) {
    try {
      const { data, error } = await supabase.functions.invoke('google-maps', {
        body: { type: 'geocode', address: query },
      } as any);

      if (!error && data?.status === 'OK' && data.results.length > 0) {
        const loc = data.results[0].geometry.location;
        return {
          lat:              loc.lat,
          lng:              loc.lng,
          formattedAddress: data.results[0].formatted_address,
        };
      }
    } catch {
      // cai para Nominatim silenciosamente
    }
  }

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(query)}` +
      `&format=json&limit=1` +
      `&viewbox=${ARAGUAINA_BBOX}&bounded=0&countrycodes=br`;

    const data = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } })
      .then(r => r.json());

    if (data.length > 0) {
      return {
        lat:              parseFloat(data[0].lat),
        lng:              parseFloat(data[0].lon),
        formattedAddress: data[0].display_name,
      };
    }
  } catch {
    return null;
  }

  return null;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    if (USE_MAPS_API) {
      const g = await googleMaps.geocodeAddressGoogle(`${lat},${lng}`) as any;
      if (g?.address) return g.address;
    }

    const url =
      `https://nominatim.openstreetmap.org/reverse?` +
      `format=json&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=pt-BR`;

    const data = await fetch(url).then(r => r.json());
    return data?.display_name ?? null;
  } catch {
    return null;
  }
}