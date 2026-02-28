import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/formatters';
import type { Ride } from '../../types/rides.types';
import toast from 'react-hot-toast';

export function AvailableRides() {
  const { user } = useAuth();
  const { setView, setCurrentRideId } = useAppStore();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);

  useEffect(() => {
    fetchAvailableRides();
    // Polling a cada 20s para novas corridas
    const interval = setInterval(fetchAvailableRides, 20000);
    return () => clearInterval(interval);
  }, []);

  const fetchAvailableRides = async () => {
    const { data } = await supabase
      .from('rides')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(20);
    setRides(data || []);
    setLoading(false);
  };

  const acceptRide = async (ride: Ride) => {
    if (!user) return;
    setAccepting(ride.id);

    try {
      // Atomic update — só aceita se ainda estiver 'pending'
      const { data, error } = await supabase
        .from('rides')
        .update({
          deliverer_id:    user.id,
          deliverer_name:  user.full_name,
          deliverer_phone: user.phone,
          status:          'accepted',
          accepted_at:     new Date().toISOString(),
        })
        .eq('id', ride.id)
        .eq('status', 'pending') // garante que não aceitou antes
        .select()
        .single();

      if (error || !data) {
        toast.error('Corrida já foi aceita por outro entregador.');
        fetchAvailableRides();
        return;
      }

      toast.success('Corrida aceita! Boa entrega! 🚴');
      setCurrentRideId(ride.id);
      setView('active-delivery');

    } catch {
      toast.error('Erro ao aceitar corrida.');
    } finally {
      setAccepting(null);
    }
  };

  if (loading) return (
    <div className="flex justify-center py-20">
      <Spinner size="lg" text="Buscando corridas..." />
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-white font-bold text-lg">
          {rides.length} corrida{rides.length !== 1 ? 's' : ''} disponível{rides.length !== 1 ? 'is' : ''}
        </h2>
        <button
          onClick={fetchAvailableRides}
          className="text-[#FF6B35] text-sm font-semibold"
        >
          ↻ Atualizar
        </button>
      </div>

      {rides.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🔍</p>
          <p className="text-slate-400">Nenhuma corrida disponível no momento</p>
          <p className="text-slate-600 text-sm mt-1">Atualizando a cada 20 segundos...</p>
        </div>
      ) : (
        rides.map(ride => (
          <div key={ride.id} className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
            {/* Tipo + Valor */}
            <div className="flex justify-between items-center mb-3">
              <span className="bg-slate-700 text-slate-300 text-xs font-semibold px-3 py-1 rounded-full">
                {ride.cargo_type}
              </span>
              <div className="text-right">
                <p className="text-green-400 font-black text-xl">
                  {formatCurrency(ride.deliverer_earning)}
                </p>
                <p className="text-slate-500 text-xs">seu ganho</p>
              </div>
            </div>

            {/* Rota */}
            <div className="space-y-2 mb-3 text-sm">
              <div className="flex gap-2">
                <span className="text-green-400 mt-0.5">●</span>
                <p className="text-slate-300 line-clamp-1">{ride.origin}</p>
              </div>
              <div className="flex gap-2">
                <span className="text-red-400 mt-0.5">●</span>
                <p className="text-slate-300 line-clamp-1">{ride.destination}</p>
              </div>
            </div>

            {/* Info */}
            <div className="flex gap-4 text-xs text-slate-500 mb-4">
              <span>📏 {formatDistance(ride.distance_km)}</span>
              <span>⏱️ {formatDuration(ride.duration_min)}</span>
              <span>💰 Total: {formatCurrency(ride.value)}</span>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => acceptRide(ride)}
              loading={accepting === ride.id}
              className="w-full"
            >
              🚴 Aceitar Corrida
            </Button>
          </div>
        ))
      )}
    </div>
  );
}
