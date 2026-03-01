import { supabase } from '../lib/supabase';
import { rideToDatabase, rideFromDatabase } from '../lib/mappers';
import { USE_MOCK } from '../config/integrations';
import { useAppStore } from '../store';
import type { Ride, CreateRideData, RideStatus } from '../types';

// ─── Criar corrida ─────────────────────────────────────────────────────────────
export async function createRide(data: CreateRideData): Promise<Ride> {
  const ride: Ride = {
    id:               `ride-${Date.now()}`,
    clientId:         data.clientId,
    clientName:       data.clientName,
    clientPhone:      data.clientPhone,
    origin:           data.origin,
    destination:      data.destination,
    cargoType:        data.cargoType,
    description:      data.cargoDescription,
    distance:         data.distance,
    duration:         data.duration,
    value:            data.price,
    delivererEarnings: Math.round(data.price * 0.85 * 100) / 100,
    platformFee:       Math.round(data.price * 0.15 * 100) / 100,
    status:           'pending',
    confirmationCode: String(Math.floor(1000 + Math.random() * 9000)),
    createdAt:        new Date().toISOString(),
  };

  if (USE_MOCK) {
    useAppStore.setState(s => ({ rides: [ride, ...s.rides] }));
    return ride;
  }

  const { id: _id, createdAt: _c, ...dbData } = rideToDatabase(ride) as any;
  const { data: newRide, error } = await (supabase as any)
    .from('rides').insert([dbData]).select().single();

  if (error) throw new Error(error.message);
  return rideFromDatabase(newRide);
}

// ─── Buscar corridas disponíveis ──────────────────────────────────────────────
export async function fetchAvailableRides(): Promise<Ride[]> {
  if (USE_MOCK) {
    return useAppStore.getState().rides.filter(r => r.status === 'pending');
  }

  const { data, error } = await supabase
    .from('rides').select('*').eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(rideFromDatabase);
}

// ─── Aceitar corrida ──────────────────────────────────────────────────────────
export async function acceptRide(
  rideId:        string,
  delivererId:   string,
  delivererName: string,
  delivererPhone: string
): Promise<void> {
  if (USE_MOCK) {
    useAppStore.setState(s => ({
      rides: s.rides.map(r =>
        r.id === rideId
          ? { ...r, status: 'accepted' as RideStatus, delivererId, delivererName, delivererPhone }
          : r
      ),
    }));
    return;
  }

  const { error } = await (supabase as any)
    .from('rides')
    .update({
      status:          'accepted',
      deliverer_id:    delivererId,
      deliverer_name:  delivererName,
      deliverer_phone: delivererPhone,
      accepted_at:     new Date().toISOString(),
    })
    .eq('id', rideId)
    .eq('status', 'pending'); // aceite atômico — evita duplo aceite

  if (error) throw new Error(error.message);

  useAppStore.setState(s => ({
    rides: s.rides.map(r =>
      r.id === rideId
        ? { ...r, status: 'accepted' as RideStatus, delivererId, delivererName, delivererPhone }
        : r
    ),
  }));
}

// ─── Atualizar status ─────────────────────────────────────────────────────────
export async function updateRideStatus(rideId: string, status: RideStatus): Promise<void> {
  if (USE_MOCK) {
    useAppStore.setState(s => ({
      rides: s.rides.map(r => r.id === rideId ? { ...r, status } : r),
    }));
    return;
  }

  const extra: Record<string, any> = { updated_at: new Date().toISOString() };
  if (status === 'collected') extra.collected_at = extra.updated_at;
  if (status === 'delivered') extra.delivered_at = extra.updated_at;
  if (status === 'cancelled') extra.cancelled_at = extra.updated_at;

  const { error } = await (supabase as any)
    .from('rides').update({ status, ...extra }).eq('id', rideId);

  if (error) throw new Error(error.message);

  useAppStore.setState(s => ({
    rides: s.rides.map(r => r.id === rideId ? { ...r, status } : r),
  }));
}

// ─── Buscar corridas do usuário ───────────────────────────────────────────────
export async function fetchRidesByUser(
  userId: string,
  userRole: 'CLIENT' | 'DELIVERER'
): Promise<Ride[]> {
  if (USE_MOCK) {
    const all = useAppStore.getState().rides;
    return userRole === 'CLIENT'
      ? all.filter(r => r.clientId    === userId)
      : all.filter(r => r.delivererId === userId);
  }

  const column = userRole === 'CLIENT' ? 'client_id' : 'deliverer_id';
  const { data, error } = await supabase
    .from('rides').select('*').eq(column, userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(rideFromDatabase);
}

// ─── Subscribe: corridas disponíveis ─────────────────────────────────────────
export function subscribeToAvailableRides(callback: (rides: Ride[]) => void): () => void {
  if (USE_MOCK) {
    callback(useAppStore.getState().rides.filter(r => r.status === 'pending'));
    return useAppStore.subscribe(s => {
      callback(s.rides.filter(r => r.status === 'pending'));
    });
  }

  const channel = supabase
    .channel('available_rides')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'rides',
      // Filtra só corridas pending — evita refetch desnecessário para
      // mudanças em corridas já aceitas/entregues/canceladas
      filter: 'status=eq.pending',
    }, () => {
      fetchAvailableRides().then(callback).catch(() => {});
    })
    .subscribe();

  fetchAvailableRides().then(callback).catch(() => {});
  return () => { channel.unsubscribe(); };
}

// ─── Subscribe: corrida específica ───────────────────────────────────────────
export function subscribeToRide(
  rideId: string,
  callback: (ride: Ride | null) => void
): () => void {
  if (USE_MOCK) {
    callback(useAppStore.getState().rides.find(r => r.id === rideId) || null);
    return useAppStore.subscribe(s => {
      callback(s.rides.find(r => r.id === rideId) || null);
    });
  }

  const fetchRide = async () => {
    const { data, error } = await supabase
      .from('rides').select('*').eq('id', rideId).single();
    if (!error && data) callback(rideFromDatabase(data));
  };

  const channel = supabase
    .channel(`ride_${rideId}`)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'rides',
      filter: `id=eq.${rideId}`,
    }, fetchRide)
    .subscribe();

  fetchRide();
  return () => { channel.unsubscribe(); };
}