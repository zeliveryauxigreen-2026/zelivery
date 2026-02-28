import { MAPS_API_KEY, USE_MAPS_API } from '../config/integrations';

if (!MAPS_API_KEY) {
  // no-op in dev when no key provided
}

export async function placeAutocomplete(input: string, sessionToken?: string) {
  if (!USE_MAPS_API) return [];
  try {
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      input
    )}&key=${encodeURIComponent(MAPS_API_KEY)}&components=country:br&language=pt-BR${sessionToken ? `&sessiontoken=${sessionToken}` : ''}`;

    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return data.predictions || [];
  } catch (err) {
    console.error('Google Places autocomplete error', err);
    return [];
  }
}

export async function placeDetails(placeId: string, sessionToken?: string) {
  if (!USE_MAPS_API) return null;
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      placeId
    )}&key=${encodeURIComponent(MAPS_API_KEY)}&fields=formatted_address,geometry&language=pt-BR${sessionToken ? `&sessiontoken=${sessionToken}` : ''}`;

    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.result) {
      return {
        address: data.result.formatted_address,
        lat: data.result.geometry.location.lat,
        lng: data.result.geometry.location.lng,
      };
    }
    return null;
  } catch (err) {
    console.error('Google Place details error', err);
    return null;
  }
}

export async function geocodeAddressGoogle(address: string) {
  if (!USE_MAPS_API) return null;
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      address
    )}&key=${encodeURIComponent(MAPS_API_KEY)}&language=pt-BR`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      const r = data.results[0];
      return { lat: r.geometry.location.lat, lng: r.geometry.location.lng, address: r.formatted_address };
    }
    return null;
  } catch (err) {
    console.error('Google geocode error', err);
    return null;
  }
}

export async function distanceMatrix(origins: string[], destinations: string[]) {
  if (!USE_MAPS_API) return null;
  try {
    const originsParam = origins.map((o) => encodeURIComponent(o)).join('|');
    const destParam = destinations.map((d) => encodeURIComponent(d)).join('|');
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?units=metric&origins=${originsParam}&destinations=${destParam}&key=${encodeURIComponent(
      MAPS_API_KEY
    )}&language=pt-BR`;

    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('Google Distance Matrix error', err);
    return null;
  }
}
