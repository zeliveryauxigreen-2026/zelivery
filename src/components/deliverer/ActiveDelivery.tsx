import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { RoutePreview } from '../maps/RoutePreview';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { formatCurrency } from '../../utils/formatters';
import type { Ride, RideStatus } from '../../types/rides.types';
import toast from 'react-hot-toast';

interface ActiveDeliveryProps {
  ride: Ride;
  onStatusUpdate: () => void;
}

export function ActiveDelivery({ ride, onStatusUpdate }: ActiveDeliveryProps) {
  const [loading, setLoading] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');

  const updateStatus = async (newStatus: RideStatus) => {
    setLoading(true);
    try {
      const update: Record<string, any> = { status: newStatus };
      if (newStatus === 'collected') update.collected_at = new Date().toISOString();
      if (newStatus === 'delivered') update.delivered_at = new Date().toISOString();

      const { error } = await (supabase.from('rides') as any).update(update).eq('id', ride.id);

      if (error) throw error;

      toast.success(`Status atualizado: ${newStatus}`);
      onStatusUpdate();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar status.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelivery = () => {
    if (confirmCode !== ride.confirmation_code) {
      toast.error('Código incorreto. Peça ao cliente o código de 4 dígitos.');
      return;
    }
    updateStatus('delivered');
  };

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      {/* Mapa com rota */}
      <RoutePreview
        originLat={ride.origin_lat!}
        originLng={ride.origin_lng!}
        destLat={ride.dest_lat!}
        destLng={ride.dest_lng!}
        polyline={ride.route_polyline}
        distanceKm={ride.distance_km}
        durationMin={ride.duration_min}
        value={ride.deliverer_earning}
      />

      {/* Endereços */}
      <div className="bg-slate-800 rounded-2xl p-4 text-sm space-y-2">
        <div>
          <span className="text-slate-400">📦 Coletar em</span>
          <p className="text-white font-medium mt-0.5">{ride.origin}</p>
        </div>
        <div>
          <span className="text-slate-400">📍 Entregar em</span>
          <p className="text-white font-medium mt-0.5">{ride.destination}</p>
        </div>
        <div className="border-t border-slate-700 pt-2 flex justify-between">
          <span className="text-slate-400">Seu ganho</span>
          <span className="text-green-400 font-black">{formatCurrency(ride.deliverer_earning)}</span>
        </div>
      </div>

      {/* Botões de ação por status */}
      {ride.status === 'accepted' && (
        <Button
          variant="secondary"
          size="lg"
          onClick={() => updateStatus('collected')}
          loading={loading}
        >
          📦 Confirmei a Coleta
        </Button>
      )}

      {ride.status === 'collected' && (
        <div className="space-y-3">
          <Input
            label="Código do cliente (4 dígitos)"
            placeholder="0000"
            value={confirmCode}
            maxLength={4}
            onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
          />
          <Button
            variant="primary"
            size="lg"
            onClick={handleConfirmDelivery}
            loading={loading}
            disabled={confirmCode.length < 4}
          >
            ✅ Confirmar Entrega
          </Button>
        </div>
      )}
    </div>
  );
}
