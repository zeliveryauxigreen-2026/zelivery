export const USE_MOCK = import.meta.env.VITE_SUPABASE_URL === '';
export const MAPS_API_KEY = import.meta.env.VITE_MAPS_API_KEY ?? '';
export const USE_MAPS_API = MAPS_API_KEY !== '';
