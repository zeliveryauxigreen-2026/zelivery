import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { formatCurrency, formatDistance, formatDateTime } from '../../utils/formatters';
import type { Ride, RideStatus } from '../../types/rides.types';
import toast from 'react-hot-toast';

const STATUS_LABEL: Record<RideStatus, string> = {
  pending:    '⏳ Aguardando',
  accepted:   '🚴 A caminho',
  collected:  '📦 Coletado',
  in_transit: '🛣️ Em trânsito',
  delivered:  '✅ Entregue',
  completed:  '🎉 Concluída',
  cancelled:  '❌ Cancelada',
};

export function ClientDashboard() {
  const { user } = useAuth();
  const { setView, setCurrentRideId } = useAppStore();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  useEffect(() => {
    if (!user) return;
    fetchRides();
  }, [user]);

  const fetchRides = async () => {
    const { data } = await supabase
      .from('rides')
      .select('*')
      .eq('client_id', user!.id)
      .order('created_at', { ascending: false });
    setRides(data || []);
    setLoading(false);
  };

  const activeRides   = rides.filter(r => !['delivered','completed','cancelled'].includes(r.status));
  const historyRides  = rides.filter(r =>  ['delivered','completed','cancelled'].includes(r.status));

  const totalSpent    = historyRides
    .filter(r => r.status !== 'cancelled')
    .reduce((sum, r) => sum + r.value, 0);

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            Olá, {user?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-400 text-sm">
            {activeRides.length > 0
              ? `${activeRides.length} entrega${activeRides.length > 1 ? 's' : ''} ativa${activeRides.length > 1 ? 's' : ''}`
              : 'Nenhuma entrega ativa'}
          </p>
        </div>
        <button
          onClick={() => setView('profile')}
          className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center text-white hover:bg-slate-600"
        >
          👤
        </button>
      </div>

      {/* Card de saldo */}
      <div className="bg-gradient-to-r from-[#FF6B35] to-orange-600 rounded-2xl p-5 mb-6">
        <p className="text-orange-100 text-sm">Saldo disponível</p>
        <p className="text-white font-black text-3xl">
          {formatCurrency(user?.wallet_balance ?? 0)}
        </p>
        <p className="text-orange-200 text-xs mt-1">
          Total gasto: {formatCurrency(totalSpent)}
        </p>
      </div>

      {/* Botão nova entrega */}
      <Button
        variant="primary"
        size="lg"
        onClick={() => setView('create-ride')}
        className="mb-6"
      >
        📦 Solicitar Nova Entrega
      </Button>

      {/* Tabs */}
      <div className="flex bg-slate-800 rounded-xl p-1 mb-4">
        {(['active', 'history'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === tab
                ? 'bg-[#FF6B35] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab === 'active' ? 'Ativas' : 'Histórico'}
          </button>
        ))}
      </div>

      {/* Lista de corridas */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner text="Carregando..." />
        </div>
      ) : (
        <div className="space-y-3">
          {(activeTab === 'active' ? activeRides : historyRides).map(ride => (
            <button
              key={ride.id}
              onClick={() => {
                setCurrentRideId(ride.id);
                setView('ride-tracking');
              }}
              className="w-full bg-slate-800 rounded-2xl p-4 text-left hover:bg-slate-700 transition-colors border border-slate-700"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-semibold text-slate-300">
                  {STATUS_LABEL[ride.status]}
                </span>
                <span className="text-[#FF6B35] font-black">{formatCurrency(ride.value)}</span>
              </div>
              <p className="text-white text-sm font-medium truncate">{ride.destination}</p>
              <p className="text-slate-500 text-xs mt-1">
                {formatDistance(ride.distance_km)} · {formatDateTime(ride.created_at)}
              </p>
            </button>
          ))}

          {(activeTab === 'active' ? activeRides : historyRides).length === 0 && (
            <div className="text-center py-10">
              <p className="text-4xl mb-3">{activeTab === 'active' ? '🛵' : '📋'}</p>
              <p className="text-slate-400">
                {activeTab === 'active' ? 'Nenhuma entrega ativa' : 'Nenhuma entrega no histórico'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
