import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { useAppStore } from '../../store';
import { subscribeToRide } from '../../services/rides.service';
import { whatsappLink } from '../../services/whatsapp.service';
import { Spinner } from '../ui/Spinner';
import { Button } from '../ui/Button';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/formatters';
import { RatingModal } from '../rating';
import type { Ride, RideStatus } from '../../types';

const STATUS_CONFIG: Record<RideStatus, { label: string; color: string; emoji: string }> = {
  pending:    { label: 'Aguardando entregador', color: 'text-yellow-400', emoji: '⏳' },
  accepted:   { label: 'Entregador a caminho',  color: 'text-blue-400',   emoji: '🚲' },
  collected:  { label: 'Item coletado',         color: 'text-purple-400', emoji: '📦' },
  in_transit: { label: 'Em trânsito',           color: 'text-cyan-400',   emoji: '🚗' },
  delivered:  { label: 'Entregue!',             color: 'text-green-400',  emoji: '✅' },
  completed:  { label: 'Concluída',             color: 'text-green-400',  emoji: '🎉' },
  cancelled:  { label: 'Cancelada',             color: 'text-red-400',    emoji: '❌' },
};

// Timeout para não travar em loading infinito se o subscribe demorar
const SUBSCRIBE_TIMEOUT_MS = 8000;

export function RideStatusPage() {
  const currentRideId = useAppStore((s) => s.currentRideId);
  const setView       = useAppStore((s) => s.setView);
  const [ride, setRide]             = useState<Ride | null>(null);
  const [loading, setLoading]       = useState(true);
  const [timedOut, setTimedOut]     = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);

  useEffect(() => {
    if (!currentRideId) return;
    let mounted = true;
    setLoading(true);
    setTimedOut(false);

    // Timeout de segurança — se não receber dados em 8s, mostra erro
    const timeout = setTimeout(() => {
      if (mounted && loading) setTimedOut(true);
    }, SUBSCRIBE_TIMEOUT_MS);

    const unsub = subscribeToRide(currentRideId, (updated) => {
      if (mounted && updated) {
        setRide(updated);
        setLoading(false);
        clearTimeout(timeout);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      unsub();
    };
  }, [currentRideId]);

  if (loading && !timedOut) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Carregando corrida..." />
      </div>
    );
  }

  if (timedOut || !ride) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-4xl mb-4">😕</p>
          <p className="text-slate-300 font-semibold mb-2">
            {timedOut ? 'Tempo esgotado ao buscar corrida.' : 'Corrida não encontrada.'}
          </p>
          <p className="text-slate-500 text-sm mb-6">Verifique sua conexão e tente novamente.</p>
          <Button variant="outline" size="md" onClick={() => setView('client-dashboard')}>
            Voltar ao Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_CONFIG[ride.status] ?? STATUS_CONFIG.pending;
  const isActive   = ['accepted', 'collected', 'in_transit'].includes(ride.status);

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto pb-10">

      {/* Status principal — emoji direto no JSX, sem dangerouslySetInnerHTML */}
      <div className="bg-slate-800 rounded-2xl p-6 text-center mb-4">
        <div className="text-5xl mb-3">{statusInfo.emoji}</div>
        <h2 className={`text-xl font-black ${statusInfo.color}`}>{statusInfo.label}</h2>
        {ride.delivererName && (
          <p className="text-slate-400 text-sm mt-2">
            Entregador: <span className="text-white font-semibold">{ride.delivererName}</span>
          </p>
        )}
      </div>

      {/* Contato via WhatsApp — aparece quando entregador está ativo */}
      {isActive && ride.delivererPhone && (
        <a
          href={whatsappLink(ride.delivererPhone)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl text-sm font-bold transition-colors mb-4"
        >
          <FaWhatsapp className="w-4 h-4" />
          Chamar Entregador no WhatsApp
        </a>
      )}

      {/* Detalhes da corrida */}
      <div className="bg-slate-800 rounded-2xl p-4 space-y-3 mb-4 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">Coleta</span>
          <span className="text-white text-right max-w-[60%] truncate">{ride.origin}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Entrega</span>
          <span className="text-white text-right max-w-[60%] truncate">{ride.destination}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Distância</span>
          <span className="text-white">{formatDistance(ride.distance)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Tempo est.</span>
          <span className="text-white">{formatDuration(ride.duration)}</span>
        </div>
        <div className="border-t border-slate-700 pt-3 flex justify-between">
          <span className="text-white font-bold">Total</span>
          <span className="text-[#FF6B35] font-black">{formatCurrency(ride.value)}</span>
        </div>
      </div>

      {/* Código de confirmação */}
      {isActive && ride.confirmationCode && (
        <div className="bg-slate-800 rounded-2xl p-4 text-center mb-4">
          <p className="text-slate-400 text-sm mb-2">Código para confirmar entrega</p>
          <div className="text-4xl font-black text-[#FF6B35] tracking-[0.3em]">
            {ride.confirmationCode}
          </div>
          <p className="text-slate-500 text-xs mt-2">Mostre este código ao entregador</p>
        </div>
      )}

      {/* Ações */}
      <div className="flex gap-3 mt-6">
        <Button variant="outline" size="md" onClick={() => setView('client-dashboard')} className="flex-1">
          Voltar
        </Button>
        {ride.status === 'delivered' && (
          <Button variant="primary" size="md" onClick={() => setRatingOpen(true)} className="flex-1">
            Avaliar
          </Button>
        )}
      </div>

      <p className="text-center text-slate-600 text-xs mt-4">
        Atualizações em tempo real via Supabase Realtime.
      </p>

      {ride.delivererId && (
        <RatingModal
          rideId={ride.id}
          ratedUserId={ride.delivererId}
          isOpen={ratingOpen}
          onClose={() => setRatingOpen(false)}
          userType="client"
        />
      )}
    </div>
  );
}