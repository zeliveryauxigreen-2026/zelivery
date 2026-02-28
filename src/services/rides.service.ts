import { supabase } from '../lib/supabase';
import { rideToDatabase, rideFromDatabase } from '../lib/mappers';
import { USE_MOCK, USE_MAPS_API } from '../config/integrations';
import * as googleMaps from './googleMaps';
import { useAppStore } from '../store';
import type { Ride, CreateRideData, RideStatus } from '../types';

export async function createRide(data: CreateRideData): Promise<Ride> {
  const ride: Ride = {
    id: `ride-${Date.now()}`,
    clientId: data.clientId,
    clientName: data.clientName,
    clientPhone: data.clientPhone,
    origin: data.origin,
    originLat: undefined,
    originLng: undefined,
    destination: data.destination,
    destLat: undefined,
    destLng: undefined,
    cargoType: data.cargoType,
    description: data.cargoDescription,
    distance: data.distance,
    duration: data.duration,
    value: data.price,
    delivererEarnings: data.price * 0.85,
    platformFee: data.price * 0.15,
    status: 'pending',
    confirmationCode: String(Math.floor(1000 + Math.random() * 9000)),
    createdAt: new Date().toISOString(),
  };

  if (!USE_MOCK && USE_MAPS_API) {
    try {
      const og = await googleMaps.geocodeAddressGoogle(data.origin);
      const dg = await googleMaps.geocodeAddressGoogle(data.destination);
      if (og) {
        ride.originLat = og.lat;
        ride.originLng = og.lng;
        ride.origin = og.address || ride.origin;
      }
      if (dg) {
        ride.destLat = dg.lat;
        ride.destLng = dg.lng;
        ride.destination = dg.address || ride.destination;
      }
    } catch {
      // geocoding falhou, continua sem coordenadas
    }
  }

  if (USE_MOCK) {
    const allRides = useAppStore.getState().rides;
    useAppStore.setState({ rides: [ride, ...allRides] });
    return ride;
  }

  const dbRide = rideToDatabase(ride);
  const { id: _id, ...dbRideWithoutId } = dbRide as any;

  const { data: newRide, error } = await (supabase as any)
    .from('rides')
    .insert([dbRideWithoutId])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return rideFromDatabase(newRide);
}

export async function fetchAvailableRides(): Promise<Ride[]> {
  if (USE_MOCK) {
    const allRides = useAppStore.getState().rides;
    return allRides.filter((r: Ride) => r.status === 'pending');
  }

  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(rideFromDatabase);
}

export async function acceptRide(rideId: string, delivererId: string): Promise<Ride | void> {
  if (USE_MOCK) {
    useAppStore.setState((state: any) => ({
      rides: state.rides.map((r: Ride) =>
        r.id === rideId ? { ...r, status: 'accepted', delivererId } : r
      ),
    }));
    return;
  }

  const { error } = await (supabase as any)
    .from('rides')
    .update({
      status: 'accepted',
      deliverer_id: delivererId,
      updated_at: new Date().toISOString(),
    } as any)
    .eq('id', rideId);

  if (error) throw new Error(error.message);

  useAppStore.setState((state: any) => ({
    rides: state.rides.map((r: Ride) =>
      r.id === rideId ? { ...r, status: 'accepted', delivererId } : r
    ),
  }));
}

export async function updateRideStatus(rideId: string, status: RideStatus): Promise<void> {
  if (USE_MOCK) {
    useAppStore.setState((state: any) => ({
      rides: state.rides.map((r: Ride) => (r.id === rideId ? { ...r, status } : r)),
    }));
    return;
  }

  const { error } = await (supabase as any)
    .from('rides')
    .update({ status } as any)
    .eq('id', rideId);

  if (error) throw new Error(error.message);

  useAppStore.setState((state: any) => ({
    rides: state.rides.map((r: Ride) => (r.id === rideId ? { ...r, status } : r)),
  }));
}

export async function updateDelivererLocation(
  rideId: string,
  lat: number,
  lng: number
): Promise<void> {
  const entry = { lat, lng, timestamp: Date.now() };

  if (USE_MOCK) {
    useAppStore.setState((state: any) => ({
      rides: state.rides.map((r: Ride) =>
        r.id === rideId
          ? { ...r, delivererLocations: [...(r.delivererLocations || []), entry] }
          : r
      ),
    }));
    return;
  }

  try {
    const { data: existing, error: fetchErr } = await (supabase as any)
      .from('rides')
      .select('deliverer_locations')
      .eq('id', rideId)
      .single();

    if (fetchErr) throw fetchErr;

    const currentArr = (existing?.deliverer_locations as any[]) || [];
    const newArr = [...currentArr, entry];

    const { error } = await (supabase as any)
      .from('rides')
      .update({
        deliverer_locations: newArr,
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', rideId);

    if (error) throw error;
  } catch {
    // falha silenciosa no tracking
  }
}

export async function fetchRidesByUser(
  userId: string,
  userRole: 'CLIENT' | 'DELIVERER'
): Promise<Ride[]> {
  if (USE_MOCK) {
    const allRides = useAppStore.getState().rides;
    if (userRole === 'CLIENT') {
      return allRides.filter((r: Ride) => r.clientId === userId);
    } else {
      return allRides.filter((r: Ride) => r.delivererId === userId);
    }
  }

  const column = userRole === 'CLIENT' ? 'client_id' : 'deliverer_id';
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq(column, userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(rideFromDatabase);
}

export function subscribeToAvailableRides(callback: (rides: Ride[]) => void): () => void {
  if (USE_MOCK) {
    callback(useAppStore.getState().rides.filter((r: Ride) => r.status === 'pending'));

    const unsubscribe = useAppStore.subscribe((state) => {
      const available = state.rides.filter((r: Ride) => r.status === 'pending');
      callback(available);
    });

    return unsubscribe;
  }

  const channel = supabase
    .channel('available_rides')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rides' },
      () => {
        fetchAvailableRides().then(callback).catch(() => {});
      }
    )
    .subscribe();

  fetchAvailableRides().then(callback).catch(() => {});

  return () => {
    channel.unsubscribe();
  };
}

export function subscribeToRide(
  rideId: string,
  callback: (ride: Ride | null) => void
): () => void {
  if (USE_MOCK) {
    const allRides = useAppStore.getState().rides as Ride[];
    callback(allRides.find((x) => x.id === rideId) || null);

    const unsubscribe = useAppStore.subscribe((state) => {
      const r = (state.rides as Ride[]).find((x) => x.id === rideId) || null;
      callback(r);
    });

    return unsubscribe;
  }

  const channel = supabase
    .channel(`ride_${rideId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rides', filter: `id=eq.${rideId}` },
      async () => {
        try {
          const { data, error } = await supabase
            .from('rides')
            .select('*')
            .eq('id', rideId)
            .single();
          if (error) throw error;
          callback(rideFromDatabase(data));
        } catch {
          // falha silenciosa
        }
      }
    )
    .subscribe();

  (async () => {
    try {
      const { data, error } = await supabase
        .from('rides')
        .select('*')
        .eq('id', rideId)
        .single();
      if (!error && data) callback(rideFromDatabase(data));
    } catch {
      // falha silenciosa
    }
  })();

  return () => {
    channel.unsubscribe();
  };
}

/**
 * Apenas para desenvolvimento!
 * Limpa todas as corridas de um usuário após confirmação
 */
export async function clearTestData(userId: string): Promise<boolean> {
  if (USE_MOCK) {
    const confirmed = window.confirm(
      '⚠️ Tem certeza? Isso vai deletar TODAS as suas corridas de teste.\n\nEssa ação é irreversível!'
    );
    if (!confirmed) return false;

    useAppStore.setState((state: any) => ({
      rides: state.rides.filter((r: Ride) => r.clientId !== userId),
    }));
    return true;
  }

  const confirmed = window.confirm(
    '⚠️ Tem certeza? Isso vai deletar TODAS as suas corridas de teste no banco de dados.\n\nEssa ação é irreversível!'
  );
  if (!confirmed) return false;

  try {
    const { error } = await supabase
      .from('rides')
      .delete()
      .eq('clientId', userId);

    if (error) throw error;
    
    // Atualiza estado local também
    useAppStore.setState((state: any) => ({
      rides: state.rides.filter((r: Ride) => r.clientId !== userId),
    }));
    
    return true;
  } catch (err) {
    console.error('Erro ao limpar dados:', err);
    throw err;
  }
}