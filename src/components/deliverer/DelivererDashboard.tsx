import { useState, useEffect, useRef } from 'react';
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
  FaMapPin,
  FaBox,
  FaRoute,
} from 'react-icons/fa';
import { useAppStore } from '../../store';
import { subscribeToAvailableRides, fetchAvailableRides } from '../../services/rides.service';
import { formatCurrency } from '../../services/pricing';
import { sendNewRideNotification } from '../../services/notifications';
import { acceptRide, updateRideStatus, updateDelivererLocation } from '../../services/rides.service';
import { openDelivererRouteToAddress } from '../../services/maps';
import { useToast } from '../ui/Toast';

export function DelivererDashboard() {
  const { currentUser, rides, setView, clearSession, setRides } = useAppStore();
  const toast = useToast();
  const [tab, setTab] = useState<'available' | 'my' | 'wallet'>('available');
  const [trackingRide, setTrackingRide] = useState<string | null>(null);
  const [deliverConfirmId, setDeliverConfirmId] = useState<string | null>(null);
  const [showConfirmationCodeFor, setShowConfirmationCodeFor] = useState<string | null>(null);
  const [availableRides, setAvailableRides] = useState(rides.filter((r) => r.status === 'pending'));
  const [isLoadingRides, setIsLoadingRides] = useState(true);
  const prevCountRef = useRef(0);

  // Fetch initial available rides and then subscribe to updates
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setIsLoadingRides(true);
        const initialRides = await fetchAvailableRides();
        if (mounted) {
          setRides(initialRides);
          setAvailableRides(initialRides.filter((r) => r.status === 'pending'));
        }
      } finally {
        if (mounted) setIsLoadingRides(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [setRides]);

  useEffect(() => {
    const unsubscribe = subscribeToAvailableRides((rs) => {
      setRides(rs);
      setAvailableRides(rs.filter((r) => r.status === 'pending'));
    });

    return () => {
      try {
        unsubscribe();
      } catch (e) {
        // ignore
      }
    };
  }, [setRides]);

  if (!currentUser) return null;

  // Monitor for new available rides and show toast + browser notification
  useEffect(() => {
    const currentPendingCount = rides.filter((r) => r.status === 'pending').length;
    
    if (prevCountRef.current > 0 && currentPendingCount > prevCountRef.current) {
      // Toast in-app
      toast('Nova corrida disponível!', 'info');
      
      // Browser notification (even if tab is in background)
      const newRides = rides.filter((r) => r.status === 'pending').slice(0, 1);
      if (newRides.length > 0) {
        const ride = newRides[0];
        sendNewRideNotification(ride.origin, ride.destination, formatCurrency(ride.delivererEarnings));
      }
    }
    
    prevCountRef.current = currentPendingCount;
  }, [rides, toast]);

  // Disable scroll when any modal is open
  useEffect(() => {
    const isModalOpen = trackingRide || deliverConfirmId || showConfirmationCodeFor;
    if (isModalOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [trackingRide, deliverConfirmId, showConfirmationCodeFor]);

  const myRides = rides.filter(
    (r) => r.delivererId === currentUser.id && (r.status === 'accepted' || r.status === 'in_transit')
  );
  const completedRides = rides.filter(
    (r) => r.delivererId === currentUser.id && r.status === 'delivered'
  );

  const totalEarnings = completedRides.reduce((sum, r) => sum + r.delivererEarnings, 0);
  const balance = (currentUser.balance || 0) + totalEarnings;

  const handleAccept = async (rideId: string) => {
    try {
      await acceptRide(rideId, currentUser.id);
      // Atualiza estado local para refletir mudanças imediatamente
      const updatedRides = rides.map(r => 
        r.id === rideId ? { ...r, status: 'accepted', delivererId: currentUser.id } : r
      );
      setRides(updatedRides);
      setAvailableRides(updatedRides.filter((r) => r.status === 'pending'));
      setTab('my'); // Muda para aba "Corre" após aceitar
      toast('Corrida aceita com sucesso!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao aceitar corrida';
      toast(message, 'error');
    }
  };

  const handleStart = async (rideId: string) => {
    try {
      await updateRideStatus(rideId, 'in_transit');
      setTrackingRide(rideId);
      toast('Entrega iniciada!', 'success');
      // Open navigation to destination in default maps app (Google Maps)
      const ride = rides.find((r) => r.id === rideId);
      if (ride) {
        try {
          openDelivererRouteToAddress(ride.destination);
        } catch (e) {
          // ignore if maps opening fails
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao iniciar entrega';
      toast(message, 'error');
    }
  };

  // Start geolocation watch when a ride is started
  useEffect(() => {
    if (!trackingRide) return;
    if (!navigator.geolocation) {
      toast('Geolocalização não disponível neste dispositivo', 'error');
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Fire-and-forget update to service (mock or supabase)
        updateDelivererLocation(trackingRide, latitude, longitude).catch(() => {
          toast('Erro ao atualizar localização', 'error');
        });
      },
      () => {
        toast('Erro ao acessar GPS', 'error');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      if (typeof id === 'number') navigator.geolocation.clearWatch(id);
    };
  }, [trackingRide]);

  const handleDeliver = async (rideId: string) => {
    // open confirmation modal on deliverer device
    setDeliverConfirmId(rideId);
  };

  const tabs = [
    { key: 'available', label: 'Disponíveis', count: availableRides.length },
    { key: 'my', label: 'Corre', count: myRides.length },
    { key: 'wallet', label: 'Carteira', count: null },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-300 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-secondary to-cyan-600 px-6 pt-6 pb-10 text-white lg:px-8 lg:pt-8">
        <div className="max-w-4xl lg:max-w-6xl mx-auto flex items-center justify-between">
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
            onClick={() => {
              clearSession();
              setView('landing');
            }}
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <FaSignOutAlt className="w-4 h-4" />
          </button>
        </div>
      </div>
      {/* Deliverer: Confirm delivery modal */}
      {deliverConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-black text-slate-900 mb-2 text-center">Confirmar entrega realizada?</h3>
            <div className="flex gap-2 mt-4">
              <button
                onClick={async () => {
                  const id = deliverConfirmId as string;
                  try {
                    await updateRideStatus(id, 'delivered');
                    setDeliverConfirmId(null);
                    setShowConfirmationCodeFor(id);
                    toast('Entrega marcada como entregue. Mostre o código para o cliente.', 'success');
                  } catch (e) {
                    toast('Erro ao marcar entrega', 'error');
                  }
                }}
                className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600"
              >
                Sim, entregue!
              </button>
              <button
                onClick={() => setDeliverConfirmId(null)}
                className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deliverer: show confirmation code to be shown to client */}
      {showConfirmationCodeFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center">
            <h3 className="text-lg font-black text-slate-900 mb-2">Código de confirmação</h3>
            <p className="text-4xl font-black text-amber-600 tracking-widest mb-3">{rides.find(r => r.id === showConfirmationCodeFor)?.confirmationCode}</p>
            <p className="text-sm text-slate-600 mb-4">Mostre este código para o cliente confirmar o recebimento</p>
            <button
              onClick={() => setShowConfirmationCodeFor(null)}
              className="w-full py-3 bg-gradient-to-r from-secondary to-cyan-600 text-white rounded-xl font-bold"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      <div className="max-w-4xl lg:max-w-6xl mx-auto px-6 lg:px-8 mt-6 space-y-6">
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
            {isLoadingRides ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
                <FaClock className="w-16 h-16 mx-auto mb-3 text-slate-400" />
                <p className="font-semibold text-slate-600">Buscando corridas disponíveis...</p>
              </div>
            ) : availableRides.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
                <FaClock className="w-16 h-16 mx-auto mb-3 text-slate-400" />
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
                    <div className="text-right">
                      <div className="text-sm text-slate-500">Você ganha:</div>
                      <div className="text-2xl font-black text-green-600">{formatCurrency(ride.delivererEarnings)}</div>
                    </div>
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

                  <div className="space-y-2">
                    <button
                      onClick={() => handleAccept(ride.id)}
                      className="w-full py-3 bg-gradient-to-r from-secondary to-cyan-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:shadow-lg transition-all active:scale-[0.98]"
                    >
                      <FaMotorcycle className="w-4 h-4" />
                      ACEITAR CORRIDA
                    </button>
                    <button
                      onClick={() => openDelivererRouteToAddress(ride.destination)}
                      className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                    >
                      <FaRoute className="w-4 h-4" />
                      Ver rota
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Corre Rides */}
        {tab === 'my' && (
          <div className="space-y-3">
            {myRides.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
                <FaBox className="w-16 h-16 mx-auto mb-3 text-slate-400" />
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

                  <div className="flex items-center gap-4 text-sm font-semibold text-slate-700 mb-3 bg-slate-50 p-2 rounded-lg">
                    <span>{ride.distance.toFixed(1)} km</span>
                    <span>•</span>
                    <span>~{ride.duration} min</span>
                  </div>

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
                    <div className="space-y-2">
                      <div className="bg-primary/5 border-2 border-primary/30 rounded-xl p-3 flex items-center gap-2">
                        <div className="flex items-center gap-1 flex-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          <span className="text-xs font-bold text-primary">GPS Ativo - Compartilhando localização</span>
                        </div>
                        <FaMapPin className="w-4 h-4 text-green-500" />
                      </div>
                      <button
                        onClick={() => openDelivererRouteToAddress(ride.destination)}
                        className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] mb-2"
                      >
                        <FaRoute className="w-4 h-4" />
                        Navegar no Maps
                      </button>
                      <button
                        onClick={() => handleDeliver(ride.id)}
                        className="w-full py-3 bg-green-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-green-600 transition-all active:scale-[0.98]"
                      >
                        <FaCheckCircle className="w-4 h-4" />
                        FINALIZAR COM CÓDIGO
                      </button>
                    </div>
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
