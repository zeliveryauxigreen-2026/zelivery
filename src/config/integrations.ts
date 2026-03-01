
// Flag: usar mock local se Supabase não estiver configurado
export const USE_MOCK = import.meta.env.VITE_SUPABASE_URL === '' ||
                        !import.meta.env.VITE_SUPABASE_URL;

// USE_MAPS_API: se true, usará Edge Function 'google-maps' para geocoding/directions
// A chave GOOGLE_MAPS_API_KEY fica protegida no servidor Supabase
export const USE_MAPS_API = import.meta.env.VITE_SUPABASE_URL !== '';

// MP_PUBLIC_KEY é segura no frontend (chave pública por design do Mercado Pago)
// Nunca expor MP_ACCESS_TOKEN ou MP_SECRET_KEY no frontend
export const MP_PUBLIC_KEY = import.meta.env.VITE_MP_PUBLIC_KEY;