import { useState } from 'react';
import {
  FaSignOutAlt,
  FaUsers,
  FaBicycle,
  FaRoute,
  FaChartBar,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaTruck,
  FaUserCheck,
  FaUserTimes,
  FaDollarSign,
} from 'react-icons/fa';
import { useAppStore } from '../store';
import { formatCurrency } from '../services/pricing';

export function AdminDashboard() {
  const { currentUser, rides, users, logout, approveDeliverer } = useAppStore();
  const [tab, setTab] = useState<'stats' | 'rides' | 'clients' | 'deliverers'>('stats');

  if (!currentUser) return null;

  const clients = users.filter((u) => u.role === 'CLIENT');
  const deliverers = users.filter((u) => u.role === 'DELIVERER');
  const pendingDeliverers = deliverers.filter((d) => !d.approved);

  const totalRevenue = rides
    .filter((r) => r.status === 'delivered')
    .reduce((sum, r) => sum + r.platformFee, 0);
  const totalRides = rides.length;
  const deliveredRides = rides.filter((r) => r.status === 'delivered').length;

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    accepted: 'bg-blue-100 text-blue-700',
    in_transit: 'bg-primary/10 text-primary',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  const statusLabels: Record<string, string> = {
    pending: 'Aguardando',
    accepted: 'Aceita',
    in_transit: 'Em Trânsito',
    delivered: 'Entregue',
    cancelled: 'Cancelada',
  };

  const tabItems = [
    { key: 'stats', label: 'Dashboard', icon: <FaChartBar className="w-3.5 h-3.5" /> },
    { key: 'rides', label: 'Corridas', icon: <FaRoute className="w-3.5 h-3.5" /> },
    { key: 'clients', label: 'Clientes', icon: <FaUsers className="w-3.5 h-3.5" /> },
    { key: 'deliverers', label: 'Entregadores', icon: <FaBicycle className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-6 pt-6 pb-10 text-white">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-sm opacity-80">Painel</p>
            <h1 className="text-2xl font-black">Admin Zelivery</h1>
          </div>
          <button
            onClick={logout}
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <FaSignOutAlt className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 -mt-6 space-y-5">
        {/* Tabs */}
        <div className="flex gap-1.5 bg-white rounded-2xl p-1.5 shadow-sm overflow-x-auto">
          {tabItems.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap px-3 ${
                tab === t.key
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Stats */}
        {tab === 'stats' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Receita (15%)', value: formatCurrency(totalRevenue), icon: <FaDollarSign className="w-5 h-5 text-green-500" />, bg: 'bg-green-50' },
                { label: 'Total Corridas', value: totalRides.toString(), icon: <FaRoute className="w-5 h-5 text-blue-500" />, bg: 'bg-blue-50' },
                { label: 'Entregues', value: deliveredRides.toString(), icon: <FaCheckCircle className="w-5 h-5 text-emerald-500" />, bg: 'bg-emerald-50' },
                { label: 'Candidatos', value: pendingDeliverers.length.toString(), icon: <FaClock className="w-5 h-5 text-amber-500" />, bg: 'bg-amber-50' },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm">
                  <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center mb-3`}>
                    {s.icon}
                  </div>
                  <p className="text-xl font-black text-slate-900">{s.value}</p>
                  <p className="text-xs text-slate-500 font-semibold">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Pending Approvals */}
            {pendingDeliverers.length > 0 && (
              <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-5">
                <h3 className="font-bold text-amber-800 mb-3 flex items-center gap-2">
                  <FaClock className="w-4 h-4" />
                  Candidatos Aguardando Aprovação
                </h3>
                {pendingDeliverers.map((d) => (
                  <div key={d.id} className="flex items-center justify-between bg-white rounded-xl p-3 mb-2">
                    <div>
                      <p className="font-bold text-sm text-slate-700">{d.fullName}</p>
                      <p className="text-xs text-slate-400">{d.email} • {d.phone}</p>
                    </div>
                    <button
                      onClick={() => approveDeliverer(d.id)}
                      className="px-4 py-2 bg-green-500 text-white text-xs font-bold rounded-xl hover:bg-green-600 transition-colors flex items-center gap-1"
                    >
                      <FaUserCheck className="w-3 h-3" />
                      Aprovar
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Recent Rides */}
            <div>
              <h3 className="font-bold text-slate-700 mb-3">Corridas Recentes</h3>
              <div className="space-y-2">
                {rides.slice(0, 5).map((ride) => (
                  <div key={ride.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-700">{ride.origin.slice(0, 30)}...</p>
                      <p className="text-xs text-slate-400">{ride.clientName} • {ride.cargoType}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${statusColors[ride.status]}`}>
                        {statusLabels[ride.status]}
                      </span>
                      <p className="text-sm font-bold text-slate-700 mt-1">{formatCurrency(ride.value)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Rides */}
        {tab === 'rides' && (
          <div className="space-y-3">
            <h3 className="font-bold text-slate-700">Todas as Corridas ({rides.length})</h3>
            {rides.map((ride) => (
              <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-start justify-between mb-2">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 ${statusColors[ride.status]}`}>
                    {ride.status === 'delivered' ? <FaCheckCircle className="w-3 h-3" /> : 
                     ride.status === 'cancelled' ? <FaTimesCircle className="w-3 h-3" /> : 
                     ride.status === 'in_transit' ? <FaTruck className="w-3 h-3" /> :
                     <FaClock className="w-3 h-3" />}
                    {statusLabels[ride.status]}
                  </span>
                  <span className="font-black text-primary">{formatCurrency(ride.value)}</span>
                </div>
                <p className="text-sm text-slate-700"><strong>Cliente:</strong> {ride.clientName}</p>
                {ride.delivererName && (
                  <p className="text-sm text-slate-700"><strong>Entregador:</strong> {ride.delivererName}</p>
                )}
                <p className="text-xs text-slate-400 mt-1">
                  {ride.cargoType} • {ride.distance.toFixed(1)} km • {formatCurrency(ride.platformFee)} taxa
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Clients */}
        {tab === 'clients' && (
          <div className="space-y-3">
            <h3 className="font-bold text-slate-700">Clientes ({clients.length})</h3>
            {clients.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FaUsers className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-700">{c.fullName}</p>
                  <p className="text-xs text-slate-400">{c.email} • {c.phone}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Deliverers */}
        {tab === 'deliverers' && (
          <div className="space-y-3">
            <h3 className="font-bold text-slate-700">Entregadores ({deliverers.length})</h3>
            {deliverers.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
                    <FaBicycle className="w-5 h-5 text-secondary" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-700">{d.fullName}</p>
                    <p className="text-xs text-slate-400">{d.email} • {d.phone}</p>
                  </div>
                </div>
                {d.approved ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
                    <FaUserCheck className="w-3 h-3" />
                    Aprovado
                  </span>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => approveDeliverer(d.id)}
                      className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-3 py-1.5 rounded-full hover:bg-green-100 transition-colors"
                    >
                      <FaUserCheck className="w-3 h-3" />
                      Aprovar
                    </button>
                    <span className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-full">
                      <FaUserTimes className="w-3 h-3" />
                      Pendente
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
