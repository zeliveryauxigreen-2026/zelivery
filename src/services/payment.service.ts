import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

type PaymentRow = Database['public']['Tables']['payments']['Row'];
type RideRow = Database['public']['Tables']['rides']['Row'];

export interface PaymentIntent {
  preferenceId: string;   // ID da preferência MP
  pixQrCode?: string;     // QR code Pix (base64)
  pixCopyPaste?: string;  // Código copia e cola
  checkoutUrl: string;    // URL do checkout MP
  sandboxUrl?: string;    // URL do sandbox para testes
}

export interface EarningsSummary {
  totalEarnings: number;
  last15Days: number;
  currentMonth: number;
  pendingBalance: number;  // ganhos ainda não sacados
  rides: {
    id: string;
    date: string;
    destination: string;
    earning: number;
    status: string;
  }[];
}

// Cria preferência de pagamento no Mercado Pago
// IMPORTANTE: Esta chamada vai para uma Edge Function do Supabase
// pois o ACCESS_TOKEN não pode ficar no frontend
export async function createPaymentPreference(
  rideId: string,
  amount: number,
  clientEmail: string,
  description: string
): Promise<PaymentIntent> {
  // ⚠️ Validar se Mercado Pago está configurado
  if (!import.meta.env.VITE_MP_PUBLIC_KEY) {
    throw new Error('MERCADO_PAGO_NAO_CONFIGURADO');
  }

  // Chamar Edge Function do Supabase (mantém ACCESS_TOKEN seguro no servidor)
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: { rideId, amount, clientEmail, description },
  });

  if (error) throw new Error('Erro ao criar pagamento: ' + error.message);
  return data as PaymentIntent;
}

// Buscar status do pagamento
export async function getPaymentStatus(rideId: string): Promise<string> {
  const { data } = await supabase
    .from('payments')
    .select('status')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single<{ status: string }>();

  return data?.status ?? 'pending';
}

// Buscar o dados de pagamento da corrida (com retry)
export async function getPaymentForRide(rideId: string) {
  const { data } = await supabase
    .from('payments')
    .select('*')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single<PaymentRow>();

  return data;
}

// Buscar resumo de ganhos do entregador
export async function getDelivererEarnings(delivererId: string): Promise<EarningsSummary> {
  const { data: rides } = await supabase
    .from('rides')
    .select('id, created_at, destination, deliverer_earning, status')
    .eq('deliverer_id', delivererId)
    .in('status', ['delivered', 'completed'])
    .order('created_at', { ascending: false })
    .returns<Array<Pick<RideRow, 'id' | 'created_at' | 'destination' | 'deliverer_earning' | 'status'>>>();

  const all = rides || [];

  const now = new Date();
  const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const last15Days = all
    .filter(r => new Date(r.created_at) >= fifteenDaysAgo)
    .reduce((s, r) => s + (r.deliverer_earning || 0), 0);

  const currentMonth = all
    .filter(r => new Date(r.created_at) >= firstOfMonth)
    .reduce((s, r) => s + (r.deliverer_earning || 0), 0);

  const totalEarnings = all.reduce((s, r) => s + (r.deliverer_earning || 0), 0);

  // Buscar saques já realizados
  const { data: payouts } = await supabase
    .from('payments')
    .select('amount')
    .eq('user_id', delivererId)
    .eq('type', 'deliverer_payout')
    .eq('status', 'completed')
    .returns<Array<Pick<PaymentRow, 'amount'>>>();

  const totalPaidOut = (payouts || []).reduce((s, p) => s + p.amount, 0);
  const pendingBalance = Math.max(0, totalEarnings - totalPaidOut);

  return {
    totalEarnings,
    last15Days,
    currentMonth,
    pendingBalance,
    rides: all.slice(0, 50).map(r => ({
      id: r.id,
      date: r.created_at,
      destination: r.destination,
      earning: r.deliverer_earning || 0,
      status: r.status,
    })),
  };
}

// Registrar solicitação de saque
export async function requestPayout(
  delivererId: string,
  amount: number,
  pixKey: string
): Promise<void> {
  const { error } = await (supabase as any)
    .from('payments')
    .insert({
      user_id: delivererId,
      type: 'deliverer_payout',
      amount,
      method: 'pix',
      status: 'pending',
      metadata: { pix_key: pixKey, requested_at: new Date().toISOString() },
    });

  if (error) throw error;
}
