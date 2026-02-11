import type { PriceBreakdown } from '../types';

export const PRICING_CONFIG = {
  BASE_FARE: 5.00,
  PER_KM_RATE: 2.50,
  MIN_FARE: 8.00,
  MAX_FARE: 100.00,
  PLATFORM_FEE: 0.15,
};

export const CARGO_MULTIPLIERS: Record<string, number> = {
  'Documentos': 1.0,
  'Comida': 1.2,
  'Bebidas': 1.1,
  'Remédios': 1.3,
  'Roupas/Calçados': 1.1,
  'Eletrônicos': 1.4,
  'Livros/Materiais': 1.0,
  'Outros': 1.2,
};

export function calculatePrice(
  distance: number,
  cargoType: string
): PriceBreakdown {
  const baseFare = PRICING_CONFIG.BASE_FARE;
  const distanceFare = distance * PRICING_CONFIG.PER_KM_RATE;
  const multiplier = CARGO_MULTIPLIERS[cargoType] || 1.0;

  const subtotal = (baseFare + distanceFare) * multiplier;
  const totalPrice = Math.max(
    PRICING_CONFIG.MIN_FARE,
    Math.min(PRICING_CONFIG.MAX_FARE, subtotal)
  );

  const platformFee = totalPrice * PRICING_CONFIG.PLATFORM_FEE;
  const delivererEarnings = totalPrice - platformFee;

  return {
    distance,
    duration: Math.ceil(distance * 4),
    baseFare,
    distanceFare,
    cargoMultiplier: multiplier,
    subtotal,
    platformFee,
    delivererEarnings,
    totalPrice,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}
