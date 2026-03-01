import type { PriceBreakdown } from '../types';
import { supabase } from '../lib/supabase';

interface PricingConfig {
  base_fee:     number;
  fee_per_km:   number;
  min_value:    number;
  max_value:    number;
  platform_pct: number;
}

const DEFAULTS: PricingConfig = {
  base_fee:     4.0,
  fee_per_km:   2.0,
  min_value:    6.0,
  max_value:    60.0,
  platform_pct: 0.15,
};

// Cache 5 minutos
let cachedConfig: PricingConfig | null = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

async function getPricingConfig(): Promise<PricingConfig> {
  if (cachedConfig && Date.now() - cacheTime < CACHE_TTL) return cachedConfig;

  try {
    const { data, error } = await supabase
      .from('pricing_config')
      .select('base_fee, fee_per_km, min_value, max_value, platform_pct')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (!error && data) {
      cachedConfig = data;
      cacheTime = Date.now();
      return data;
    }
  } catch {
    // usa defaults
  }

  return DEFAULTS;
}

// Sincronizado com CargoType em types/index.ts
// Pedidos: desativado por enquanto, usa multiplicador padrão
export const CARGO_MULTIPLIERS: Record<string, number> = {
  'Encomenda': 1.0,  // padrão
  'Outros':    1.0,  // padrão
  'Pedidos':   1.0,  // em breve — mesmo preço por enquanto
};

export async function calculateRidePrice(
  distanceKm: number,
  cargoType:  string
): Promise<PriceBreakdown> {
  const cfg        = await getPricingConfig();
  const multiplier = CARGO_MULTIPLIERS[cargoType] ?? 1.0;
  const subtotal   = (cfg.base_fee + distanceKm * cfg.fee_per_km) * multiplier;
  const total      = Math.max(cfg.min_value, Math.min(cfg.max_value, subtotal));
  const platformFee      = Math.round(total * cfg.platform_pct * 100) / 100;
  const delivererEarning = Math.round((total - platformFee) * 100) / 100;

  return { subtotal, platformFee, delivererEarning, total, distanceKm };
}