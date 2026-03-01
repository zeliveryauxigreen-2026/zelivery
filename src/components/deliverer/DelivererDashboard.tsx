import { useState, useEffect, useRef } from 'react';
import {
  FaSignOutAlt, FaMapMarkerAlt, FaFlag, FaBicycle,
  FaHandHoldingUsd, FaMotorcycle, FaClock, FaWhatsapp,
  FaCheckCircle, FaRoute,
} from 'react-icons/fa';
import { useAppStore } from '../../store';
import { subscribeToAvailableRides, fetchAvailableRides, updateRideStatus } from '../../services/rides.service';
import { formatCurrency } from '../../utils/formatters';
import { sendNewRideNotification } from '../../services/notifications';
import { acceptRide } from '../../services/rides.service';
import { openDelivererRoute } from '../../services/maps';
import { getDelivererEarnings } from '../../services/payment.service';
import { useToast } from '../ui/Toast';

// Formata número para link wa.me
function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${full}`;
}

export function DelivererDashboard() {
  const { currentUser, rides, setView, clearSession, setRides } = useAppStore();
  const toast = useToast();
  const [tab, setTab]                         = useState<'available' | 'my' | 'wallet'>('available');
  const [availableRides, setAvailableRides]   = useState(rides.filter((r) => r.status === 'pending'));
  const [isLoadingRides, setIsLoadingRides]   = useState(true);
  const [earnings, setEarnings]               = useState<any>(null);
  const [isLoadingEarnings, setIsLoadingEarnings] = useState(false);
  const [acceptingId, setAcceptingId]         = useState<string | null>(null);
  const prevCountRef                          = useRef(0);

  // Corridas ativas do entregador — inclui todos os status ativos
  const myRides = rides.filter(
    (r) => r.delivererId === currentUser?.id &&
           ['accepted', 'collected', 'in_transit'].includes(r.status)
  );

  const completedRides = earnings?.rides ?? [];

  const tabs = [
    { key: 'available', label: 'Disponíveis', count: availableRides.length },
    { key: 'my',        label: 'Minhas',       count: myRides.length },
    { key: 'wallet',    label: 'Carteira' },
  ];

  // Carregar ganhos
  useEffect(() => {
    if (!currentUser?.id) return;
    let mounted = true;
    (async () => {
      try {
        setIsLoadingEarnings(true);
        const data = await getDelivererEarnings(currentUser.id);
        if (mounted) setEarnings(data);
      } catch { toast('Erro ao carregar saldo', 'error'); }
      finally { if (mounted) setIsLoadingEarnings(false); }
    })();
    return () => { mounted = false; };
  }, [currentUser?.id]);

  // Fetch inicial — um único efeito, sem race condition com subscribe
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setIsLoadingRides(true);
        const initialRides = await fetchAvailableRides();
        if (!mounted) return;
        setRides(initialRides);
        setAvailableRides(initialRides.filter((r) => r.status === 'pending'));
      } finally {
        if (mounted) setIsLoadingRides(false);
      }
    })();
    return () => { mounted = false; };
  }, [setRides]);

  // Subscribe em tempo real — separado do fetch para não sobrescrever estado inicial
  useEffect(() => {
    const unsubscribe = subscribeToAvailableRides((rs) => {
      setRides(rs);
      setAvailableRides(rs.filter((r) => r.status === 'pending'));
    });
    return () => { try { unsubscribe(); } catch {} };
  }, [setRides]);

  // Notificação de nova corrida
  useEffect(() => {
    const currentCount = rides.filter((r) => r.status === 'pending').length;
    if (prevCountRef.current > 0 && currentCount > prevCountRef.current) {
      toast('Nova corrida disponível!', 'info');
      const newest = rides.filter((r) => r.status === 'pending')[0];
      if (newest) sendNewRideNotification(newest.origin, newest.destination, formatCurrency(newest.delivererEarnings));
    }
    prevCountRef.current = currentCount;
  }, [rides]);

  if (!currentUser) return null;

  const handleAccept = async (rideId: string) => {
    try {
      setAcceptingId(rideId);
      await acceptRide(rideId, currentUser.id, currentUser.fullName || 'Entregador', currentUser.phone);
      toast('Corrida aceita!', 'success');
      setTab('my');
    } catch { toast('Erro ao aceitar corrida', 'error'); }
    finally { setAcceptingId(null); }
  };

  const handleUpdateStatus = async (rideId: string, status: string) => {
    try {
      await updateRideStatus(rideId, status as any);
      toast('Status atualizado!', 'success');
    } catch { toast('Erro ao atualizar status', 'error'); }
  };

  const balance       = earnings?.pendingBalance  ?? 0;
  const totalEarnings = earnings?.totalEarnings   ?? 0;

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto pb-10">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            Olá, {currentUser.fullName?.split(' ')[0] || 'Entregador'}
          </h1>
          <p className="text-slate-400 text-sm">
            {myRides.length > 0 ? `${myRides.length} entrega${myRides.length > 1 ? 's' : ''} ativa${myRides.length > 1 ? 's' : ''}` : 'Nenhuma entrega ativa'}
          </p>
        </div>
        <button onClick={() => { clearSession(); setView('landing'); }} aria-label="Sair"
          className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center text-slate-300 hover:bg-slate-600 active:bg-slate-500 transition-colors">
          <FaSignOutAlt className="w-4 h-4" />
        </button>
      </div>

      {/* Saldo */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-5 mb-6">
        <p className="text-green-100 text-xs font-medium uppercase tracking-wide">Saldo disponível</p>
        <p className="text-white font-black text-3xl mt-1">
          {isLoadingEarnings ? 'Carregando...' : formatCurrency(balance)}
        </p>
        <p className="text-green-200 text-xs mt-1">
          Total ganho: {isLoadingEarnings ? '--' : formatCurrency(totalEarnings)}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-800 rounded-xl p-1 mb-4">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t.key ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white active:text-slate-200'}`}>
            {t.label}{typeof t.count === 'number' && t.count > 0 ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {/* ── Disponíveis ── */}
      {tab === 'available' && (
        <div className="space-y-3">
          {isLoadingRides ? (
            <div className="flex flex-col items-center justify-center py-12">
              <FaClock className="w-14 h-14 mb-3 text-slate-600" />
              <p className="font-semibold text-slate-500">Buscando corridas...</p>
            </div>
          ) : availableRides.length === 0 ? (
            <div className="text-center py-14">
              <p className="text-5xl mb-3">📪</p>
              <p className="text-slate-400 text-sm">Nenhuma corrida disponível</p>
            </div>
          ) : (
            availableRides.map((ride) => (
              <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full flex items-center gap-1">
                    <FaClock className="w-3 h-3" />Aguardando
                  </span>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Você ganha:</div>
                    <div className="text-2xl font-black text-green-600">{formatCurrency(ride.delivererEarnings)}</div>
                  </div>
                </div>
                <div className="space-y-2 text-sm mb-3">
                  <div className="flex items-start gap-2">
                    <FaMapMarkerAlt className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                    <span className="text-slate-700">{ride.origin}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <FaFlag className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                    <span className="text-slate-700">{ride.destination}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 mb-4">
                  <span>{ride.cargoType}</span>
                  <span>•</span>
                  <span>{ride.distance?.toFixed(1)} km</span>
                  <span>•</span>
                  <span>~{ride.duration} min</span>
                </div>
                <div className="space-y-2">
                  <button onClick={() => handleAccept(ride.id)} disabled={acceptingId === ride.id}
                    className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-60">
                    <FaMotorcycle className="w-4 h-4" />
                    {acceptingId === ride.id ? 'Aceitando...' : 'ACEITAR CORRIDA'}
                  </button>
                  <button onClick={() => openDelivererRoute(ride.origin, ride.destination)}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all">
                    <FaFlag className="w-4 h-4" />Ver rota
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Minhas entregas ── */}
      {tab === 'my' && (
        <div className="space-y-3">
          {myRides.length === 0 ? (
            <div className="text-center py-14">
              <p className="text-5xl mb-3">📪</p>
              <p className="text-slate-400 text-sm">Nenhuma entrega ativa</p>
            </div>
          ) : (
            myRides.map((ride) => (
              <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 ${ride.status === 'in_transit' ? 'bg-cyan-50 text-cyan-600' : 'bg-blue-50 text-blue-600'}`}>
                    <FaBicycle className="w-3 h-3" />
                    {ride.status === 'accepted' ? 'Aceita' : ride.status === 'collected' ? 'Coletado' : 'Em Trânsito'}
                  </span>
                  <span className="font-bold text-green-600">{formatCurrency(ride.delivererEarnings)}</span>
                </div>

                <div className="space-y-2 text-sm mb-3">
                  <div className="flex items-start gap-2">
                    <FaMapMarkerAlt className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                    <span className="text-slate-700">{ride.origin}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <FaFlag className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                    <span className="text-slate-700">{ride.destination}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400 mb-3">
                  <span>{ride.distance?.toFixed(1)} km</span>
                  <span>•</span>
                  <span>~{ride.duration} min</span>
                </div>

                {/* Contato com cliente via WhatsApp */}
                {ride.clientPhone && (
                  <a href={whatsappLink(ride.clientPhone)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-xl text-sm font-bold transition-colors mb-2">
                    <FaWhatsapp className="w-4 h-4" />
                    Falar com {ride.clientName || 'Cliente'}
                  </a>
                )}

                {/* Ver rota */}
                <button onClick={() => openDelivererRoute(ride.origin, ride.destination)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all mb-2">
                  <FaRoute className="w-4 h-4" />Ver rota
                </button>

                {/* Atualizar status */}
                {ride.status === 'accepted' && (
                  <button onClick={() => handleUpdateStatus(ride.id, 'in_transit')}
                    className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 active:scale-[0.98] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all">
                    <FaMotorcycle className="w-4 h-4" />Iniciar Entrega
                  </button>
                )}
                {ride.status === 'in_transit' && (
                  <button onClick={() => handleUpdateStatus(ride.id, 'delivered')}
                    className="w-full py-2.5 bg-green-500 hover:bg-green-600 active:scale-[0.98] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all">
                    <FaCheckCircle className="w-4 h-4" />Confirmar Entrega
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Carteira ── */}
      {tab === 'wallet' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-xl">
            <p className="text-sm opacity-80 mb-1">Saldo disponível</p>
            <p className="text-4xl font-black">
              {isLoadingEarnings ? 'Carregando...' : formatCurrency(balance)}
            </p>
            <p className="text-xs opacity-70 mt-2">{completedRides.length} entregas concluídas</p>
          </div>

          <button className="w-full py-4 bg-white border-2 border-green-200 text-green-700 font-black rounded-2xl flex items-center justify-center gap-2 hover:bg-green-50 active:scale-[0.98] transition-all">
            <FaHandHoldingUsd className="w-5 h-5" />SOLICITAR SAQUE
          </button>

          <h3 className="font-bold text-slate-300 mt-2">Histórico de Entregas</h3>
          {completedRides.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">Nenhuma entrega concluída</p>
          ) : (
            completedRides.map((ride: any) => (
              <div key={ride.id} className="bg-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{ride.cargoType}</p>
                  <p className="text-xs text-slate-400">{ride.distance?.toFixed(1)} km • ~{ride.duration} min</p>
                </div>
                <span className="font-black text-green-400">+{formatCurrency(ride.delivererEarnings)}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Botão flutuante de suporte WhatsApp */}
      <a href="https://wa.me/5566999917102?text=Ol%C3%A1%21%20Preciso%20de%20suporte%20com%20o%20Zelivery.%20%F0%9F%93%A6" target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-green-500 hover:bg-green-600 active:bg-green-700 rounded-full flex items-center justify-center shadow-lg transition-colors"
        aria-label="Suporte WhatsApp">
        <FaWhatsapp className="w-7 h-7 text-white" />
      </a>
    </div>
  );
}