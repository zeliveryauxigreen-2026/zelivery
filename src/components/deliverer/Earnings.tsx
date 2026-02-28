import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAppStore } from '../../store';
import {
  getDelivererEarnings,
  requestPayout,
  EarningsSummary,
} from '../../services/payment.service';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import toast from 'react-hot-toast';

export function Earnings() {
  const { user } = useAuth();
  const { setView } = useAppStore();
  const [data, setData] = useState<EarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'15d' | 'month' | 'all'>('15d');
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [pixKey, setPixKey] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadEarnings();
  }, [user]);

  const loadEarnings = async () => {
    try {
      setLoading(true);
      const earnings = await getDelivererEarnings(user!.id);
      setData(earnings);
    } catch (err) {
      console.error('Error loading earnings:', err);
      toast.error('Erro ao carregar ganhos');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!user || !data) return;
    if (data.pendingBalance < 20) {
      toast.error('Saldo mínimo para saque é R$ 20,00');
      return;
    }
    if (!pixKey.trim()) {
      toast.error('Informe sua chave Pix');
      return;
    }

    setPayoutLoading(true);
    try {
      await requestPayout(user.id, data.pendingBalance, pixKey);
      toast.success('Solicitação de saque enviada! Processamento em até 2 dias úteis.');
      setShowPayoutModal(false);
      setPixKey('');
      // Recarregar dados
      await loadEarnings();
    } catch (err) {
      console.error('Payout error:', err);
      toast.error('Erro ao solicitar saque.');
    } finally {
      setPayoutLoading(false);
    }
  };

  const getTabValue = () => {
    if (!data) return 0;
    if (tab === '15d') return data.last15Days;
    if (tab === 'month') return data.currentMonth;
    return data.totalEarnings;
  };

  const getTabRides = () => {
    if (!data) return [];
    const now = new Date();
    const fifteenAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    if (tab === '15d') return data.rides.filter(r => new Date(r.date) >= fifteenAgo);
    if (tab === 'month') return data.rides.filter(r => new Date(r.date) >= firstOfMonth);
    return data.rides;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Carregando ganhos..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => setView('deliverer-dashboard')}
          className="text-slate-400 hover:text-white transition-colors"
        >
          ←
        </button>
        <h1 className="text-2xl font-black text-white">💰 Meus Ganhos</h1>
      </div>

      {/* Card saldo disponível para saque */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-5 mb-6">
        <p className="text-green-100 text-sm mb-1">Saldo disponível para saque</p>
        <p className="text-white font-black text-4xl">
          {formatCurrency(data?.pendingBalance ?? 0)}
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => setShowPayoutModal(true)}
          disabled={(data?.pendingBalance ?? 0) < 20}
        >
          📤 Solicitar Saque
        </Button>
        {(data?.pendingBalance ?? 0) < 20 && (
          <p className="text-green-200 text-xs mt-2">Mínimo R$ 20,00 para sacar</p>
        )}
      </div>

      {/* Tabs de período */}
      <div className="flex bg-slate-800 rounded-xl p-1 mb-4 gap-1">
        {(
          [
            { key: '15d', label: 'Últimos 15 dias' },
            { key: 'month', label: 'Este mês' },
            { key: 'all', label: 'Total' },
          ] as const
        ).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === key ? 'bg-[#FF6B35] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Valor do período */}
      <div className="bg-slate-800 rounded-2xl p-4 text-center mb-4">
        <p className="text-slate-400 text-sm">Ganhos no período</p>
        <p className="text-white font-black text-3xl">{formatCurrency(getTabValue())}</p>
        <p className="text-slate-500 text-xs mt-1">{getTabRides().length} entregas</p>
      </div>

      {/* Lista de corridas */}
      <div className="space-y-2">
        {getTabRides().length === 0 ? (
          <div className="text-center py-10">
            <p className="text-slate-400">Nenhuma entrega neste período</p>
          </div>
        ) : (
          getTabRides().map(ride => (
            <div
              key={ride.id}
              className="bg-slate-800 rounded-xl p-3 flex justify-between items-center"
            >
              <div>
                <p className="text-white text-sm truncate max-w-[200px]">
                  {ride.destination}
                </p>
                <p className="text-slate-500 text-xs">{formatDateTime(ride.date)}</p>
              </div>
              <p className="text-green-400 font-black">+{formatCurrency(ride.earning)}</p>
            </div>
          ))
        )}
      </div>

      {/* Modal de saque */}
      {showPayoutModal && (
        <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md pb-8">
            <h3 className="text-white font-black text-xl mb-1">Solicitar Saque</h3>
            <p className="text-slate-400 text-sm mb-4">
              Valor:{' '}
              <span className="text-green-400 font-bold">
                {formatCurrency(data?.pendingBalance ?? 0)}
              </span>
            </p>
            <div className="mb-4">
              <label className="text-slate-300 text-sm font-medium block mb-2">
                Sua chave Pix
              </label>
              <input
                type="text"
                placeholder="CPF, email, telefone ou chave aleatória"
                value={pixKey}
                onChange={e => setPixKey(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-[#FF6B35]"
              />
            </div>
            <p className="text-slate-500 text-xs mb-4">
              ⏱️ Processamento em até 2 dias úteis após aprovação.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowPayoutModal(false);
                  setPixKey('');
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={handleRequestPayout}
                loading={payoutLoading}
                className="flex-1"
              >
                Confirmar Saque
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
