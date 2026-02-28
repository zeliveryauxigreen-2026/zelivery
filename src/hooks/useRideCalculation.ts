import { useState } from 'react';
import { calculateRoute, RouteResult } from '../services/maps';
import { geocodeAddress, GeocodedAddress } from '../services/geocoding';
import { calculateRidePrice } from '../services/pricing';
import type { PriceBreakdown } from '../types';

export interface RideCalculation {
  route: RouteResult;
  price: PriceBreakdown;
  origin: GeocodedAddress;
  destination: GeocodedAddress;
}

export function useRideCalculation() {
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RideCalculation | null>(null);

  const calculate = async (
    originAddress: string,
    destinationAddress: string,
    cargoType: string
  ): Promise<RideCalculation | null> => {
    setIsCalculating(true);
    setError(null);
    setResult(null);

    try {
      // 1. Geocodificar endereços
      const [origin, destination] = await Promise.all([
        geocodeAddress(originAddress),
        geocodeAddress(destinationAddress),
      ]);

      if (!origin) throw new Error('Não foi possível encontrar o endereço de origem.');
      if (!destination) throw new Error('Não foi possível encontrar o endereço de destino.');

      // 2. Calcular rota
      const route = await calculateRoute(
        origin.lat, origin.lng,
        destination.lat, destination.lng
      );

      // 3. Calcular preço
      const price = await calculateRidePrice(route.distanceKm, cargoType);

      const calculation: RideCalculation = { route, price, origin, destination };
      setResult(calculation);
      return calculation;

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao calcular rota. Tente novamente.';
      setError(message);
      return null;
    } finally {
      setIsCalculating(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  return { calculate, reset, isCalculating, error, result };
}
