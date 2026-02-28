import { useEffect, useState } from 'react';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../ui/Spinner';
import { Button } from '../ui/Button';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/formatters';
import { RatingModal } from '../rating';
import type { Ride, RideStatus } from '../../types/rides.types';

const STATUS_CONFIG: Record<RideStatus, { label: string; emoji: string; color: string }> = {
  pending: { label: 'Aguardando entregador', emoji: '⏳', color: 'text-yellow-400' },
  accepted: { label: 'Entregador a caminho', emoji: '🚴', color: 'text-blue-400' },
  collected: { label: 'Item coletado', emoji: '📦', color: 'text-purple-400' },
  in_transit: { label: 'Em trânsito', emoji: '🛣️', color: 'text-cyan-400' },
  delivered: { label: 'Entregue!', emoji: '✅', color: 'text-green-400' },
  completed: { label: 'Concluída', emoji: '🎉', color: 'text-green-400' },
  cancelled: { label: 'Cancelada', emoji: '❌', color: 'text-red-400' },
};

export function RideStatusPage() {
  const currentRideId = useAppStore((s) => s.currentRideId);
  const setView = useAppStore((s) => s.setView);
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [ratingOpen, setRatingOpen] = useState(false);

  const fetchRide = async () => {
    if (!currentRideId) return;
    const { data } = await supabase.from('rides').select('*').eq('id', currentRideId).single();
    setRide(data as Ride | null);
    setLoading(false);
  };

  useEffect(() => {
    fetchRide();
    // Polling a cada 15 segundos (sem Realtime/GPS)
    const interval = setInterval(fetchRide, 15000);
    return () => clearInterval(interval);
  }, [currentRideId]);

  if (loading)
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Carregando corrida..." />
      </div>
    );

  if (!ride)
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <p className="text-red-400">Corrida não encontrada.</p>
      </div>
    );

  const statusInfo = STATUS_CONFIG[ride.status];

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      {/* Status principal */}
      <div className="bg-slate-800 rounded-2xl p-6 text-center mb-4">
        <div className="text-5xl mb-3">{statusInfo.emoji}</div>
        <h2 className={`text-xl font-black ${statusInfo.color}`}>{statusInfo.label}</h2>
        {ride.deliverer_name && (
          <p className="text-slate-400 text-sm mt-2">
            Entregador: <span className="text-white">{ride.deliverer_name}</span>
          </p>
        )}
      </div>

      {/* Detalhes da corrida */}
      <div className="bg-slate-800 rounded-2xl p-4 space-y-3 mb-4 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">Coleta</span>
          <span className="text-white text-right max-w-[60%]">{ride.origin}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Entrega</span>
          <span className="text-white text-right max-w-[60%]">{ride.destination}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Distância</span>
          <span className="text-white">{formatDistance(ride.distance_km)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Tempo est.</span>
          <span className="text-white">{formatDuration(ride.duration_min)}</span>
        </div>
        <div className="border-t border-slate-700 pt-3 flex justify-between">
          <span className="text-white font-bold">Total</span>
          <span className="text-[#FF6B35] font-black">{formatCurrency(ride.value)}</span>
        </div>
      </div>

      {/* Código de confirmação */}
      {(ride.status === 'accepted' || ride.status === 'collected') && (
        <div className="bg-slate-800 rounded-2xl p-4 text-center mb-4">
          <p className="text-slate-400 text-sm mb-2">Código para confirmar entrega</p>
          <div className="text-4xl font-black text-[#FF6B35] tracking-[0.3em]">
            {ride.confirmation_code}
          </div>
          <p className="text-slate-500 text-xs mt-2">Mostre este código ao entregador</p>
        </div>
      )}

      {/* Botões de ação */}
      <div className="flex gap-3 mt-6">
        <Button
          variant="outline"
          size="md"
          onClick={() => setView('client-dashboard')}
          className="flex-1"
        >
          Voltar
        </Button>
        {ride.status === 'delivered' && (
          <Button
            variant="primary"
            size="md"
            onClick={() => setRatingOpen(true)}
            className="flex-1"
          >
            ⭐ Avaliar
          </Button>
        )}
      </div>

      {/* Atualização automática */}
      <p className="text-center text-slate-600 text-xs mt-4">Atualizando a cada 15 segundos...</p>

      {/* Rating Modal */}
      {ride.deliverer_id && (
        <RatingModal
          rideId={ride.id}
          ratedUserId={ride.deliverer_id}
          isOpen={ratingOpen}
          onClose={() => setRatingOpen(false)}
          userType="client"
        />
      )}
    </div>
  );
}
