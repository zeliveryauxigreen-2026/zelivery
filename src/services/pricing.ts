import type { PriceBreakdown } from '../types';
import { supabase } from '../lib/supabase';

// Constantes padrão (fallback local)
const DEFAULT_BASE_FEE = 4.0;
const DEFAULT_FEE_PER_KM = 2.0;
const DEFAULT_MIN_VALUE = 6.0;
const DEFAULT_PLATFORM_PCT = 0.15;
const DEFAULT_MAX_VALUE = 60.0;

// Cache local (evitar busca repetida)
let cachedConfig: PricingConfig | null = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

interface PricingConfig {
  base_fee: number;
  fee_per_km: number;
  min_value: number;
  max_value: number;
  platform_pct: number;
}

async function getPricingConfig(): Promise<PricingConfig> {
  const now = Date.now();
  if (cachedConfig && (now - cacheTime) < CACHE_TTL) {
    return cachedConfig;
  }

  try {
    const { data, error } = await supabase
      .from('pricing_config')
      .select('base_fee, fee_per_km, min_value, max_value, platform_pct')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (!error && data) {
      cachedConfig = data;
      cacheTime = now;
      return data;
    }
  } catch (err) {
    console.warn('Usando config de preços padrão (fallback)', err);
  }

  return {
    base_fee: DEFAULT_BASE_FEE,
    fee_per_km: DEFAULT_FEE_PER_KM,
    min_value: DEFAULT_MIN_VALUE,
    max_value: DEFAULT_MAX_VALUE,
    platform_pct: DEFAULT_PLATFORM_PCT,
  };
}

export const CARGO_MULTIPLIERS: Record<string, number> = {
  'Comida caseira': 1.0,
  'Remédio': 1.0,
  'Documento': 0.8,
  'Presente': 1.1,
  'Roupa': 1.0,
  'Chave / Objeto pequeno': 0.8,
  'Encomenda': 1.2,
  'Frágil': 1.4,
  'Outros': 1.0,
};

export async function calculateRidePrice(distanceKm: number, cargoType: string): Promise<PriceBreakdown> {
  const cfg = await getPricingConfig();
  
  const baseFare = cfg.base_fee;
  const distanceFare = distanceKm * cfg.fee_per_km;
  const multiplier = CARGO_MULTIPLIERS[cargoType] ?? 1.0;

  const subtotal = (baseFare + distanceFare) * multiplier;
  const totalPrice = Math.max(cfg.min_value, Math.min(cfg.max_value, subtotal));

  const platformFee = Math.round(totalPrice * cfg.platform_pct * 100) / 100;
  const delivererEarning = Math.round((totalPrice - platformFee) * 100) / 100;

  return {
    subtotal,
    platformFee,
    delivererEarning,
    total: totalPrice,
    distanceKm,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}