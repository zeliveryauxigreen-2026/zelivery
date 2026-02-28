import { USE_MAPS_API } from '../config/integrations';
import * as googleMaps from './googleMaps';

export interface AddressSuggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: string;
}

export interface GeocodedAddress {
  lat: number;
  lng: number;
  formattedAddress: string;
}

/**
 * Busca endereços enquanto usuário digita (autocomplete)
 * Usa Nominatim (OpenStreetMap) - GRATUITO
 */
export async function searchAddress(
  query: string,
  city: string = 'Araguaína'
): Promise<AddressSuggestion[]> {
  if (query.length < 3) return [];

  try {
    // Prefer Google Places if API key is configured
    if (USE_MAPS_API) {
      const preds = await googleMaps.placeAutocomplete(query);
      return preds.map((p: any) => ({ display_name: p.description, lat: '', lon: '', place_id: p.place_id }));
    }

    const searchQuery = `${query}, ${city}, Tocantins, Brasil`;
    const url = `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(searchQuery)}&` +
      `format=json&` +
      `addressdetails=1&` +
      `limit=5&` +
      `countrycodes=br`;

    const response = await fetch(url, {
      // NOTE: browsers don't allow custom User-Agent; Nominatim prefers an identifiable header.
      // We include a minimal header but Nominatim may ignore it from browsers.
      headers: {
        'Accept-Language': 'pt-BR'
      }
    });

    if (!response.ok) return [];
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Erro ao buscar endereço:', error);
    return [];
  }
}

/**
 * Pega coordenadas de um endereço específico com bias para Araguaína-TO
 */
export async function geocodeAddress(
  address: string
): Promise<GeocodedAddress | null> {
  // Adicionar ", Araguaína" se não mencionado
  const query = address.toLowerCase().includes('araguaína') || 
                address.toLowerCase().includes('araguaina')
    ? address 
    : `${address}, Araguaína, TO`;

  if (USE_MAPS_API) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?` +
        `address=${encodeURIComponent(query)}` +
        `&region=br` +
        `&bounds=-7.25,-48.45|-6.95,-48.05` + // bbox Araguaína
        `&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.status === 'OK' && data.results.length > 0) {
        const result = data.results[0];
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          formattedAddress: result.formatted_address,
        };
      }
    } catch (err) {
      console.warn('Google Geocoding falhou, usando Nominatim', err);
    }
  }

  // Fallback Nominatim com viewbox de Araguaína
  try {
    const url = `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(query)}` +
      `&format=json&limit=1` +
      `&viewbox=-48.45,-7.25,-48.05,-6.95` +
      `&bounded=0` +
      `&countrycodes=br`;

    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'pt-BR'
      }
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        formattedAddress: data[0].display_name,
      };
    }
  } catch (err) {
    console.error('Geocoding falhou completamente', err);
  }

  return null;
}

/**
 * Reverse geocode: coordenadas -> endereço legível
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    if (USE_MAPS_API) {
      const g = await googleMaps.geocodeAddressGoogle(`${lat},${lng}`);
      if (g && g.address) return g.address;
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      String(lat)
    )}&lon=${encodeURIComponent(String(lng))}&addressdetails=1&accept-language=pt-BR`;

    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data.display_name) return data.display_name as string;
    return null;
  } catch (error) {
    console.error('Erro no reverse geocoding:', error);
    return null;
  }
}
