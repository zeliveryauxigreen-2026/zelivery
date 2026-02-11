import { useState } from 'react';
import {
  FaSignOutAlt,
  FaMapMarkerAlt,
  FaFlag,
  FaBicycle,
  FaWallet,
  FaCheckCircle,
  FaPlayCircle,
  FaHandHoldingUsd,
  FaMotorcycle,
  FaClock,
} from 'react-icons/fa';
import { useAppStore } from '../store';
import { formatCurrency } from '../services/pricing';

export function DelivererDashboard() {
  const { currentUser, rides, setView, logout, updateRide } = useAppStore();
  const [tab, setTab] = useState<'available' | 'my' | 'wallet'>('available');

  if (!currentUser) return null;

  const availableRides = rides.filter((r) => r.status === 'pending');
  const myRides = rides.filter(
    (r) => r.delivererId === currentUser.id && (r.status === 'accepted' || r.status === 'in_transit')
  );
  const completedRides = rides.filter(
    (r) => r.delivererId === currentUser.id && r.status === 'delivered'
  );

  const totalEarnings = completedRides.reduce((sum, r) => sum + r.delivererEarnings, 0);
  const balance = (currentUser.balance || 0) + totalEarnings;

  const handleAccept = (rideId: string) => {
    updateRide(rideId, {
      delivererId: currentUser.id,
      delivererName: currentUser.fullName,
      delivererPhone: currentUser.phone,
      status: 'accepted',
    });
  };

  const handleStart = (rideId: string) => {
    updateRide(rideId, { status: 'in_transit' });
  };

  const handleDeliver = (rideId: string) => {
    const code = prompt('Digite o código de confirmação do cliente:');
    const ride = rides.find((r) => r.id === rideId);
    if (ride && code === ride.confirmationCode) {
      updateRide(rideId, { status: 'delivered' });
    } else {
      alert('Código incorreto! Tente novamente.');
    }
  };

  const tabs = [
    { key: 'available', label: 'Disponíveis', count: availableRides.length },
    { key: 'my', label: 'Minhas', count: myRides.length },
    { key: 'wallet', label: 'Carteira', count: null },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-secondary to-cyan-600 px-6 pt-6 pb-10 text-white">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
              <FaBicycle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm opacity-80">Entregador</p>
              <h1 className="text-xl font-black">{currentUser.fullName}</h1>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <FaSignOutAlt className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 -mt-6 space-y-5">
        {/* Balance Card */}
        <div className="bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
              <FaWallet className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-semibold">Saldo</p>
              <p className="text-xl font-black text-green-600">{formatCurrency(balance)}</p>
            </div>
          </div>
          <span className="text-xs text-slate-400">{completedRides.length} entregas</span>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white rounded-2xl p-1.5 shadow-sm">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
                tab === t.key
                  ? 'bg-secondary text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {t.label}
              {t.count !== null && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  tab === t.key ? 'bg-white/20' : 'bg-slate-100'
                }`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Available Rides */}
        {tab === 'available' && (
          <div className="space-y-3">
            {availableRides.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
                <p className="text-4xl mb-3">🕐</p>
                <p className="font-semibold text-slate-600">Nenhuma corrida disponível</p>
                <p className="text-sm text-slate-400 mt-1">Aguarde novas solicitações</p>
              </div>
            ) : (
              availableRides.map((ride) => (
                <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full flex items-center gap-1">
                      <FaClock className="w-3 h-3" />
                      Aguardando
                    </span>
                    <span className="text-lg font-black text-green-600">{formatCurrency(ride.delivererEarnings)}</span>
                  </div>

                  <div className="space-y-2 text-sm mb-3">
                    <div className="flex items-start gap-2">
                      <FaMapMarkerAlt className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                      <span className="text-slate-700">{ride.origin}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <FaFlag className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                      <span className="text-slate-700">{ride.destination}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
                    <span>{ride.cargoType}</span>
                    <span>{ride.distance.toFixed(1)} km</span>
                    <span>~{ride.duration} min</span>
                  </div>

                  <button
                    onClick={() => handleAccept(ride.id)}
                    className="w-full py-3 bg-gradient-to-r from-secondary to-cyan-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:shadow-lg transition-all active:scale-[0.98]"
                  >
                    <FaMotorcycle className="w-4 h-4" />
                    ACEITAR CORRIDA
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* My Rides */}
        {tab === 'my' && (
          <div className="space-y-3">
            {myRides.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
                <p className="text-4xl mb-3">📦</p>
                <p className="font-semibold text-slate-600">Nenhuma corrida ativa</p>
                <p className="text-sm text-slate-400 mt-1">Aceite uma corrida disponível!</p>
              </div>
            ) : (
              myRides.map((ride) => (
                <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 ${
                      ride.status === 'accepted'
                        ? 'bg-blue-50 text-blue-600'
                        : 'bg-primary/10 text-primary'
                    }`}>
                      <FaBicycle className="w-3 h-3" />
                      {ride.status === 'accepted' ? 'Aceita' : 'Em Trânsito'}
                    </span>
                    <span className="font-bold text-green-600">{formatCurrency(ride.delivererEarnings)}</span>
                  </div>

                  <div className="space-y-2 text-sm mb-3">
                    <div className="flex items-start gap-2">
                      <FaMapMarkerAlt className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                      <span className="text-slate-700">{ride.origin}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <FaFlag className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                      <span className="text-slate-700">{ride.destination}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mb-3">
                    Cliente: <strong>{ride.clientName}</strong> — {ride.clientPhone}
                  </p>

                  {ride.status === 'accepted' && (
                    <button
                      onClick={() => handleStart(ride.id)}
                      className="w-full py-3 bg-primary text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-primary/90 transition-all active:scale-[0.98]"
                    >
                      <FaPlayCircle className="w-4 h-4" />
                      INICIAR ENTREGA
                    </button>
                  )}

                  {ride.status === 'in_transit' && (
                    <button
                      onClick={() => handleDeliver(ride.id)}
                      className="w-full py-3 bg-green-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-green-600 transition-all active:scale-[0.98]"
                    >
                      <FaCheckCircle className="w-4 h-4" />
                      FINALIZAR COM CÓDIGO
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Wallet */}
        {tab === 'wallet' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-xl">
              <p className="text-sm opacity-80 mb-1">Saldo disponível</p>
              <p className="text-4xl font-black">{formatCurrency(balance)}</p>
              <p className="text-xs opacity-70 mt-2">{completedRides.length} entregas concluídas</p>
            </div>

            <button className="w-full py-4 bg-white border-2 border-green-200 text-green-700 font-black rounded-2xl flex items-center justify-center gap-2 hover:bg-green-50 transition-all">
              <FaHandHoldingUsd className="w-5 h-5" />
              SOLICITAR SAQUE
            </button>

            <h3 className="font-bold text-slate-700 mt-4">Histórico de Entregas</h3>
            {completedRides.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">Nenhuma entrega concluída</p>
            ) : (
              completedRides.map((ride) => (
                <div key={ride.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-700">{ride.cargoType}</p>
                    <p className="text-xs text-slate-400">{ride.distance.toFixed(1)} km • ~{ride.duration} min</p>
                  </div>
                  <span className="font-black text-green-600">{formatCurrency(ride.delivererEarnings)}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
