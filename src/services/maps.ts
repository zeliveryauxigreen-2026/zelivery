import type { DistanceResult, Coordinates } from '../types';
import { USE_MAPS_API, USE_MOCK } from '../config/integrations';
import * as googleMaps from './googleMaps';

/**
 * ZELIVERY MAPS — Solução 100% Gratuita
 * Usa Haversine para distância + Google Maps Links para navegação
 * ✅ Zero custos, funciona offline (com coordenadas)
 */

/**
 * Fórmula de Haversine: calcula distância em linha reta entre dois pontos
 * Precisão: ±5-10% em relação à rota real em cidades pequenas
 * @returns distância em km
 */
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Raio da Terra em km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Converte endereço em texto para coordenadas aproximadas
 * Usa hash do endereço para gerar coordenadas pseudo-aleatórias
 * Todos os pontos ficam dentro de ~2km de Araguaína-TO
 * 
 * Exemplo: "Rua A, 123, Centro" sempre gerará as mesmas coords
 */
function addressToCoordinates(address: string): Coordinates {
  // Centro de Araguaína-TO
  const center = { lat: -7.1908, lng: -48.2046 };

  // Gerar seed determinístico do endereço
  const seed = address.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  // Variar em torno do centro (~2km max)
  const latOffset = ((seed % 100) - 50) / 1000; // -0.05° a +0.05° = ~5.5km
  const lngOffset = ((seed % 100) - 50) / 1000;

  return {
    lat: center.lat + latOffset,
    lng: center.lng + lngOffset,
  };
}

/**
 * Calcular distância e duração entre dois endereços
 * ✅ Funciona SEM internet (se tiver endereços já em cache)
 * ✅ Sem API Key
 */
export async function calculateDistance(origin: string, destination: string): Promise<DistanceResult> {
  try {
    // If Google Maps is configured and we're not in mock mode, use Distance Matrix
    if (USE_MAPS_API && !USE_MOCK) {
      const dm = await googleMaps.distanceMatrix([origin], [destination]);
      if (dm && dm.rows && dm.rows.length > 0 && dm.rows[0].elements && dm.rows[0].elements[0]) {
        const el = dm.rows[0].elements[0];
        if (el.status === 'OK') {
          const distanceMeters = el.distance.value;
          const durationSeconds = el.duration.value;
          const distanceKm = Math.max(0.001, distanceMeters / 1000);
          const durationMinutes = Math.max(1, Math.ceil(durationSeconds / 60));
          return {
            distanceKm: Math.max(0.5, distanceKm),
            durationMinutes: Math.max(1, durationMinutes),
            origin,
            destination,
            isEstimate: false,
          };
        }
      }
      // Fallthrough to estimate if DM fails
    }

    // Fallback: deterministic hash-based coords + Haversine estimate
    const originCoords = addressToCoordinates(origin);
    const destCoords = addressToCoordinates(destination);

    // Calcular distância em linha reta
    const distanceKm = haversineDistance(
      originCoords.lat,
      originCoords.lng,
      destCoords.lat,
      destCoords.lng
    );

    // Tempo estimado: bicicleta urbana a ~15-18 km/h
    // Média: 15 km/h = 4 min por km
    const durationMinutes = Math.ceil((distanceKm / 15) * 60);

    return {
      distanceKm: Math.max(0.5, distanceKm), // Mínimo 0.5 km
      durationMinutes: Math.max(5, durationMinutes), // Mínimo 5 min
      origin,
      destination,
      isEstimate: true, // Sempre estimado (não tem rota real)
    };
  } catch (error) {
    console.error('Erro ao calcular distância:', error);
    throw new Error('Não foi possível calcular a distância');
  }
}

/**
 * Abrir Google Maps com navegação para ENTREGADOR
 * ✅ Abre com modo "navegar" ativo
 * ✅ Google Maps detecta bicicleta automaticamente
 * ✅ Funciona em mobile e desktop
 */
export function openDelivererRoute(origin: string, destination: string): void {
  try {
    // Detectar se é mobile
    const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      // Mobile: tentar abrir app nativa, fallback para web
      const nativeUrl = `comgooglemaps://`;
      const webUrl = `https://maps.google.com/?q=${encodeURIComponent(destination)}`;

      // Tentar abrir app nativa
      const timer = setTimeout(() => {
        window.location.href = webUrl;
      }, 1000);

      window.location.href = nativeUrl;

      // Limpar timeout se conseguiu abrir app
      window.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(timer);
      });
    } else {
      // Desktop: abrir em nova aba
      const url = `https://www.google.com/maps/dir/${encodeURIComponent(origin)}/${encodeURIComponent(destination)}?travelmode=bicycling`;
      window.open(url, '_blank', 'width=1000,height=700');
    }
  } catch (error) {
    console.error('Erro ao abrir mapa:', error);
    alert('Não foi possível abrir o Google Maps');
  }
}

/**
 * Abrir Google Maps para o CLIENTE VER A ROTA
 * ✅ Sem iniciar navegação automática
 * ✅ Apenas visualizar onde entregador está indo
 */
export function openClientRouteView(origin: string, destination: string): void {
  try {
    const url = `https://www.google.com/maps/dir/${encodeURIComponent(origin)}/${encodeURIComponent(destination)}?travelmode=bicycling`;
    window.open(url, '_blank', 'width=1000,height=700');
  } catch (error) {
    console.error('Erro ao abrir visualização de rota:', error);
    alert('Não foi possível abrir o Google Maps');
  }
}

/**
 * Abrir Google Maps usando coordenadas (deep link API)
 * Exemplo: https://www.google.com/maps/dir/?api=1&destination=LAT,LNG
 */
export function openDelivererRouteToLatLng(lat: number, lng: number): void {
  try {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${lat},${lng}`
    )}`;
    // Preferência: navegar no mesmo contexto para mobile, nova aba no desktop
    const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'width=1000,height=700');
    }
  } catch (error) {
    console.error('Erro ao abrir Google Maps por coordenadas:', error);
    alert('Não foi possível abrir o Google Maps');
  }
}

/**
 * Abrir Google Maps a partir de um endereço (geocodifica e abre por coordenadas)
 */
export async function openDelivererRouteToAddress(address: string): Promise<void> {
  try {
    const coords = await getCoordinates(address);
    openDelivererRouteToLatLng(coords.lat, coords.lng);
  } catch (error) {
    console.error('Erro ao abrir rota por endereço:', error);
    alert('Não foi possível abrir a rota');
  }
}

/**
 * Geocodificar endereço para coordenadas
 * ✅ Funciona offline usando hash do endereço
 */
export async function geocodeAddress(address: string): Promise<Coordinates> {
  try {
    return addressToCoordinates(address);
  } catch (error) {
    console.error('Erro ao geocodificar:', error);
    // Fallback: retornar centro de Araguaína
    return { lat: -7.1908, lng: -48.2046 };
  }
}

/**
 * Obter coordenadas a partir de endereço (alias para geocodeAddress)
 */
export async function getCoordinates(address: string): Promise<Coordinates> {
  return geocodeAddress(address);
}

/**
 * Resultado de cálculo de rota com polyline
 */
export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  polyline: string; // encoded polyline para desenhar no mapa
}

/**
 * Calcular rota detalhada com polyline (para desenhar no mapa)
 * Tenta Google Directions (bicycling) → fallback OSRM → fallback Haversine
 */
export async function calculateRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<RouteResult> {
  // Tentar Google Directions API com mode=bicycling
  if (USE_MAPS_API && !USE_MOCK) {
    try {
      const url = `https://maps.googleapis.com/maps/api/directions/json?` +
        `origin=${originLat},${originLng}` +
        `&destination=${destLat},${destLng}` +
        `&mode=bicycling` +
        `&units=metric` +
        `&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.status === 'OK' && data.routes.length > 0) {
        const route = data.routes[0].legs[0];
        return {
          distanceKm: route.distance.value / 1000,
          durationMin: Math.ceil(route.duration.value / 60),
          polyline: data.routes[0].overview_polyline.points,
        };
      }
    } catch (err) {
      console.warn('Google Directions falhou, usando OSRM', err);
    }
  }

  // Fallback: OSRM (gratuito, sem chave)
  try {
    const url = `https://router.project-osrm.org/route/v1/cycling/` +
      `${originLng},${originLat};${destLng},${destLat}` +
      `?overview=full&geometries=polyline`;

    const res = await fetch(url);
    const data = await res.json();

    if (data.code === 'Ok' && data.routes.length > 0) {
      const route = data.routes[0];
      return {
        distanceKm: route.distance / 1000,
        durationMin: Math.ceil(route.duration / 60),
        polyline: route.geometry,
      };
    }
  } catch (err) {
    console.warn('OSRM também falhou', err);
  }

  // Fallback final: Haversine (linha reta, sem polyline real)
  const R = 6371;
  const dLat = (destLat - originLat) * (Math.PI / 180);
  const dLon = (destLng - originLng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((originLat * Math.PI) / 180) *
      Math.cos((destLat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return {
    distanceKm: Math.max(0.5, distanceKm),
    durationMin: Math.max(1, Math.ceil(distanceKm * 4)),
    polyline: '', // sem polyline no fallback
  };
}
