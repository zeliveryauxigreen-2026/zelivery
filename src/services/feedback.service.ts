import { supabase } from '../lib/supabase';
import { USE_MOCK } from '../config/integrations';

export async function createComplaint(rideId: string, clientId: string, reason: string) {
  if (USE_MOCK) {
    try {
      const prev = JSON.parse(localStorage.getItem('mock_complaints') || '[]');
      prev.push({ id: `c-${Date.now()}`, ride_id: rideId, client_id: clientId, reason, created_at: new Date().toISOString() });
      localStorage.setItem('mock_complaints', JSON.stringify(prev));
    } catch (e) {
      // ignore in mock
    }
    return;
  }

  const { error } = await supabase.from('complaints').insert([
    { ride_id: rideId, client_id: clientId, reason },
  ] as any);

  if (error) throw new Error(error.message);
}

export async function createRating(opts: {
  rideId: string;
  clientId: string;
  delivererId: string;
  score: number;
  comment?: string | null;
}) {
  if (USE_MOCK) {
    try {
      const prev = JSON.parse(localStorage.getItem('mock_ratings') || '[]');
      prev.push({ id: `r-${Date.now()}`, ride_id: opts.rideId, client_id: opts.clientId, deliverer_id: opts.delivererId, score: opts.score, comment: opts.comment || null, created_at: new Date().toISOString() });
      localStorage.setItem('mock_ratings', JSON.stringify(prev));
    } catch (e) {
      // ignore
    }
    return;
  }

  const { error } = await supabase.from('ratings').insert([
    {
      ride_id: opts.rideId,
      client_id: opts.clientId,
      deliverer_id: opts.delivererId,
      score: opts.score,
      comment: opts.comment || null,
    },
  ] as any);

  if (error) throw new Error(error.message);
}
