import type { DistanceResult, Coordinates } from '../types';
import { USE_MAPS_API, USE_MOCK } from '../config/integrations';
import { supabase } from '../lib/supabase';
import * as googleMaps from './googleMaps';

const ARAGUAINA_CENTER: Coordinates = { lat: -7.1908, lng: -48.2046 };

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function addressToCoordinates(address: string): Coordinates {
  const seed = address.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const offset = ((seed % 100) - 50) / 1000;
  return {
    lat: ARAGUAINA_CENTER.lat + offset,
    lng: ARAGUAINA_CENTER.lng + offset,
  };
}

// Fix: window.open em todos os casos — o SO decide se abre o app Maps
// window.location.href no mobile navega para fora do PWA
function openGoogleMaps(url: string): void {
  window.open(url, '_blank');
}

export interface RouteResult {
  distanceKm:  number;
  durationMin: number;
  polyline:    string;
}

export async function calculateDistance(origin: string, destination: string): Promise<DistanceResult> {
  if (USE_MAPS_API && !USE_MOCK) {
    try {
      const dm = await googleMaps.distanceMatrix([origin], [destination]) as any;
      const el = dm?.rows?.[0]?.elements?.[0];
      if (el?.status === 'OK') {
        return {
          distanceKm:      Math.max(0.5, el.distance.value / 1000),
          durationMinutes: Math.max(1, Math.ceil(el.duration.value / 60)),
          origin,
          destination,
          isEstimate: false,
        };
      }
    } catch {
      // cai no fallback
    }
  }

  const o = addressToCoordinates(origin);
  const d = addressToCoordinates(destination);
  const distanceKm = haversineDistance(o.lat, o.lng, d.lat, d.lng);

  return {
    distanceKm:      Math.max(0.5, distanceKm),
    durationMinutes: Math.max(5, Math.ceil((distanceKm / 15) * 60)),
    origin,
    destination,
    isEstimate: true,
  };
}

export async function calculateRoute(
  originLat: number, originLng: number,
  destLat:   number, destLng:   number
): Promise<RouteResult> {
  // Google Directions via Edge Function
  if (USE_MAPS_API && !USE_MOCK) {
    try {
      const { data, error } = await supabase.functions.invoke('google-maps', {
        body: {
          type:        'directions',
          origin:      `${originLat},${originLng}`,
          destination: `${destLat},${destLng}`,
        },
      } as any);

      if (!error && data?.status === 'OK' && data.routes.length > 0) {
        const leg = data.routes[0].legs[0];
        return {
          distanceKm:  leg.distance.value / 1000,
          durationMin: Math.ceil(leg.duration.value / 60),
          polyline:    data.routes[0].overview_polyline.points,
        };
      }
    } catch {
      // cai para OSRM
    }
  }

  // OSRM (gratuito, sem API key)
  try {
    const url =
      `https://router.project-osrm.org/route/v1/cycling/` +
      `${originLng},${originLat};${destLng},${destLat}` +
      `?overview=full&geometries=polyline`;

    const data = await fetch(url).then(r => r.json());
    if (data.code === 'Ok' && data.routes.length > 0) {
      return {
        distanceKm:  data.routes[0].distance / 1000,
        durationMin: Math.ceil(data.routes[0].duration / 60),
        polyline:    data.routes[0].geometry,
      };
    }
  } catch {
    // cai para haversine
  }

  // Haversine (fallback final)
  const distanceKm = haversineDistance(originLat, originLng, destLat, destLng);
  return {
    distanceKm:  Math.max(0.5, distanceKm),
    durationMin: Math.max(1, Math.ceil(distanceKm * 4)),
    polyline:    '',
  };
}

export async function geocodeAddress(address: string): Promise<Coordinates> {
  try {
    return addressToCoordinates(address);
  } catch {
    return ARAGUAINA_CENTER;
  }
}

export function openDelivererRoute(origin: string, destination: string): void {
  const url =
    `https://www.google.com/maps/dir/${encodeURIComponent(origin)}/` +
    `${encodeURIComponent(destination)}?travelmode=bicycling`;
  openGoogleMaps(url);
}

export function openRouteToLatLng(lat: number, lng: number): void {
  openGoogleMaps(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
}

export function openClientRouteView(origin: string, destination: string): void {
  openDelivererRoute(origin, destination);
}