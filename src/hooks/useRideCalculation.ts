import { useState } from 'react';
import { calculateRoute } from '../services/maps';
import { geocodeAddress } from '../services/geocoding';
import { calculateRidePrice } from '../services/pricing';
import type { PriceBreakdown } from '../types';
import type { RouteResult } from '../services/maps';
import type { GeocodedAddress } from '../services/geocoding';

export interface RideCalculation {
  route:       RouteResult;
  price:       PriceBreakdown;
  origin:      GeocodedAddress;
  destination: GeocodedAddress;
}

export function useRideCalculation() {
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [result, setResult] = useState<RideCalculation | null>(null);

  const calculate = async (
    originAddress:      string,
    destinationAddress: string,
    cargoType:          string,
    originCoords?:      { lat: number; lng: number }
  ): Promise<RideCalculation | null> => {
    setIsCalculating(true);
    setError(null);
    setResult(null);

    try {
      // 1. Se originCoords foi fornecido, use direto; caso contrário, geocodifique
      let origin: GeocodedAddress;
      if (originCoords) {
        origin = {
          lat: originCoords.lat,
          lng: originCoords.lng,
          formattedAddress: originAddress,
        };
      } else {
        const geocoded = await geocodeAddress(originAddress);
        if (!geocoded) throw new Error('Endereço de origem não encontrado.');
        origin = geocoded;
      }

      // 2. Geocodificar o destino
      const destination = await geocodeAddress(destinationAddress);
      if (!destination) throw new Error('Endereço de destino não encontrado.');

      // 2. Calcular rota (Google → OSRM → Haversine)
      const route = await calculateRoute(
        origin.lat,      origin.lng,
        destination.lat, destination.lng
      );

      // 3. Calcular preço com multiplicador por tipo de carga
      const price = await calculateRidePrice(route.distanceKm, cargoType);

      const calculation: RideCalculation = { route, price, origin, destination };
      setResult(calculation);
      return calculation;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao calcular rota.');
      return null;
    } finally {
      setIsCalculating(false);
    }
  };

  const reset = () => { setResult(null); setError(null); };

  return { calculate, reset, isCalculating, error, result };
}