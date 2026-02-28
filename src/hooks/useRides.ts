import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Ride } from '../types';

export function useRides() {
  const { user } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetchRides();
  }, [user?.id]);

  const fetchRides = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!user?.id) {
        setRides([]);
        return;
      }
      const column = user.role === 'CLIENT' ? 'client_id' : 'deliverer_id';
      const { data, error: err } = await supabase
        .from('rides')
        .select('*')
        .eq(column, user.id)
        .order('created_at', { ascending: false });

      if (err) {
        setError(err.message);
      } else {
        setRides((data as Ride[]) || []);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao buscar viagens';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return { rides, loading, error, refetch: fetchRides };
}
