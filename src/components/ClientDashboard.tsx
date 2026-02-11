import {
  FaPlusCircle,
  FaBicycle,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaTruck,
  FaSignOutAlt,
  FaMapMarkerAlt,
  FaFlag,
} from 'react-icons/fa';
import { useAppStore } from '../store';
import { formatCurrency } from '../services/pricing';

export function ClientDashboard() {
  const { currentUser, rides, setView, logout, updateRide } = useAppStore();
  if (!currentUser) return null;

  const myRides = rides.filter((r) => r.clientId === currentUser.id);
  const pending = myRides.filter((r) => r.status === 'pending');
  const active = myRides.filter((r) => r.status === 'accepted' || r.status === 'in_transit');
  const completed = myRides.filter((r) => r.status === 'delivered');

  const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    pending: { label: 'Aguardando', color: 'bg-amber-100 text-amber-700', icon: <FaClock className="w-3 h-3" /> },
    accepted: { label: 'Aceita', color: 'bg-blue-100 text-blue-700', icon: <FaBicycle className="w-3 h-3" /> },
    in_transit: { label: 'Em Trânsito', color: 'bg-primary/10 text-primary', icon: <FaTruck className="w-3 h-3" /> },
    delivered: { label: 'Entregue', color: 'bg-green-100 text-green-700', icon: <FaCheckCircle className="w-3 h-3" /> },
    cancelled: { label: 'Cancelada', color: 'bg-red-100 text-red-700', icon: <FaTimesCircle className="w-3 h-3" /> },
  };

  return (
    <div className="min-h-screen bg-slate-300 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-orange-600 px-6 pt-6 pb-10 text-white">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-sm opacity-80">Olá,</p>
            <h1 className="text-2xl font-black">{currentUser.fullName}</h1>
          </div>
          <button
            onClick={logout}
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <FaSignOutAlt className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pt-6 space-y-6">
        {/* New Ride Button */}
        <button
          onClick={() => setView('create-ride')}
          className="w-full bg-gradient-to-r from-primary to-orange-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/30 flex items-center justify-center gap-2 hover:shadow-xl transition-all active:scale-[0.98]"
        >
          <FaPlusCircle className="w-5 h-5" />
          MINHAS CORRIDAS
        </button>

        {/* Rides List */}
        <div>
          <h2 className="text-lg font-black text-green-400 mb-3">Minhas Corridas</h2>
          {myRides.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
              <p className="text-4xl mb-3">🚴</p>
              <p className="text-slate-500 font-semibold">Nenhuma corrida ainda</p>
              <p className="text-sm text-slate-400 mt-1">Crie sua primeira corrida acima!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myRides.map((ride) => {
                const st = statusConfig[ride.status] || statusConfig.pending;
                return (
                  <div key={ride.id} className="bg-white rounded-2xl p-5 shadow-sm">
                    <div className="flex items-start justify-between mb-3">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${st.color}`}>
                        {st.icon}
                        {st.label}
                      </span>
                      <span className="text-lg font-black text-primary">{formatCurrency(ride.value)}</span>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <FaMapMarkerAlt className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                        <span className="text-slate-700">{ride.origin}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <FaFlag className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                        <span className="text-slate-700">{ride.destination}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                      <span>{ride.cargoType} • {ride.distance.toFixed(1)} km</span>
                      <span>~{ride.duration} min</span>
                    </div>

                    {ride.status === 'pending' && (
                      <button
                        onClick={() => updateRide(ride.id, { status: 'cancelled' })}
                        className="mt-3 w-full py-2 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl text-xs font-bold hover:opacity-90 transition-opacity"
                      >
                        Cancelar Corrida
                      </button>
                    )}

                    {ride.delivererName && (
                      <div className="mt-3 bg-secondary/5 border border-secondary/20 rounded-xl p-3">
                        <p className="text-xs font-bold text-secondary">Entregador: {ride.delivererName}</p>
                        <p className="text-xs text-slate-500">{ride.delivererPhone}</p>
                      </div>
                    )}

                    {ride.confirmationCode && ride.status === 'in_transit' && (
                      <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                        <p className="text-xs text-amber-700 font-semibold">Código de Confirmação</p>
                        <p className="text-2xl font-black text-amber-600 tracking-widest">{ride.confirmationCode}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}