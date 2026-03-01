import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

type PaymentRow = Database['public']['Tables']['payments']['Row'];
type RideRow    = Database['public']['Tables']['rides']['Row'];

export interface PaymentIntent {
  preferenceId: string;
  pixQrCode?:    string;
  pixCopyPaste?: string;
  checkoutUrl:  string;
  sandboxUrl?:  string;
}

export interface EarningsSummary {
  totalEarnings:  number;
  last15Days:     number;
  currentMonth:   number;
  pendingBalance: number;
  rides: {
    id:          string;
    date:        string;
    destination: string;
    earning:     number;
    status:      string;
  }[];
}

// Cria preferência via Edge Function — ACCESS_TOKEN nunca fica no frontend
export async function createPaymentPreference(
  rideId:      string,
  amount:      number,
  clientEmail: string,
  description: string
): Promise<PaymentIntent> {
  if (!import.meta.env.VITE_MP_PUBLIC_KEY) {
    throw new Error('MERCADO_PAGO_NAO_CONFIGURADO');
  }

  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: { rideId, amount, clientEmail, description },
  });

  if (error) throw new Error('Erro ao criar pagamento: ' + error.message);
  return data as PaymentIntent;
}

// Buscar status do pagamento — maybeSingle evita erro quando ainda não há pagamento
export async function getPaymentStatus(rideId: string): Promise<string> {
  const { data } = await supabase
    .from('payments')
    .select('status')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();  // fix: .single() lançava erro se não encontrasse nada

  return (data as any)?.status ?? 'pending';
}

// Buscar dados de pagamento da corrida
export async function getPaymentForRide(rideId: string) {
  const { data } = await supabase
    .from('payments')
    .select('*')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<PaymentRow>(); // mesmo fix

  return data;
}

// Resumo de ganhos do entregador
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
  const firstOfMonth   = new Date(now.getFullYear(), now.getMonth(), 1);

  const last15Days    = all.filter(r => new Date(r.created_at) >= fifteenDaysAgo)
                           .reduce((s, r) => s + (r.deliverer_earning || 0), 0);
  const currentMonth  = all.filter(r => new Date(r.created_at) >= firstOfMonth)
                           .reduce((s, r) => s + (r.deliverer_earning || 0), 0);
  const totalEarnings = all.reduce((s, r) => s + (r.deliverer_earning || 0), 0);

  const { data: payouts } = await supabase
    .from('payments')
    .select('amount')
    .eq('user_id', delivererId)
    .eq('type', 'deliverer_payout')
    .eq('status', 'completed')
    .returns<Array<Pick<PaymentRow, 'amount'>>>();

  const totalPaidOut   = (payouts || []).reduce((s, p) => s + p.amount, 0);
  const pendingBalance = Math.max(0, totalEarnings - totalPaidOut);

  return {
    totalEarnings, last15Days, currentMonth, pendingBalance,
    rides: all.slice(0, 50).map(r => ({
      id: r.id, date: r.created_at, destination: r.destination,
      earning: r.deliverer_earning || 0, status: r.status,
    })),
  };
}

// Solicitação de saque via Pix
export async function requestPayout(
  delivererId: string,
  amount:      number,
  pixKey:      string
): Promise<void> {
  const { error } = await (supabase as any).from('payments').insert({
    user_id: delivererId,
    type:    'deliverer_payout',
    amount,
    method:  'pix',
    status:  'pending',
    metadata: { pix_key: pixKey, requested_at: new Date().toISOString() },
  });

  if (error) throw error;
}