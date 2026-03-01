import { useState, useEffect, useRef } from 'react';
import {
  FaPlusCircle, FaBicycle, FaClock, FaCheckCircle, FaTimesCircle,
  FaTruck, FaSignOutAlt, FaMapMarkerAlt, FaFlag, FaStar,
  FaThumbsUp, FaQuestionCircle, FaMapMarkedAlt, FaWhatsapp,
} from 'react-icons/fa';
import { useAppStore } from '../../store';
import { fetchRidesByUser, subscribeToRide, updateRideStatus } from '../../services/rides.service';
import { formatCurrency } from '../../utils/formatters';
import { openClientRouteView } from '../../services/maps';
import { sendDeliveryStatusNotification } from '../../services/notifications';
import { useToast } from '../ui/Toast';
import { createComplaint, createRating } from '../../services/feedback.service';
import type { Ride } from '../../types';

// Formata número para link wa.me (adiciona DDI 55 se não tiver)
function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${full}`;
}

const STATUS_CONFIG = {
  pending:    { label: 'Aguardando',  color: 'bg-amber-100 text-amber-700',  icon: FaClock       },
  accepted:   { label: 'Aceita',     color: 'bg-blue-100 text-blue-700',    icon: FaBicycle     },
  in_transit: { label: 'Em Trânsito',color: 'bg-primary/10 text-primary',   icon: FaTruck       },
  delivered:  { label: 'Entregue',   color: 'bg-green-100 text-green-700',  icon: FaCheckCircle },
  cancelled:  { label: 'Cancelada',  color: 'bg-red-100 text-red-700',      icon: FaTimesCircle },
};

function RideCard({ ride, onCancel, onRate, onViewRoute }: {
  ride: Ride;
  onCancel: () => void;
  onRate: () => void;
  onViewRoute: () => void;
}) {
  const st   = STATUS_CONFIG[ride.status as keyof typeof STATUS_CONFIG];
  const Icon = st?.icon ?? FaClock;
  const isActive = ride.status === 'accepted' || ride.status === 'in_transit';

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${st?.color}`}>
          <Icon className="w-3 h-3" />{st?.label}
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
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700">{ride.distance?.toFixed(1)} km</span>
          <span>•</span>
          <span className="font-semibold text-slate-700">~{ride.duration} min</span>
        </div>
        <span className="text-slate-400">{ride.cargoType}</span>
      </div>

      {ride.status === 'pending' && (
        <button onClick={onCancel} className="mt-3 w-full py-2 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98]">
          Cancelar Corrida
        </button>
      )}

      {isActive && (
        <div className="mt-3 bg-gradient-to-br from-primary/10 to-orange-100 border-2 border-primary/20 rounded-2xl p-4">
          {ride.delivererName && (
            <>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Entregador Confirmado</p>
                <FaCheckCircle className="w-4 h-4 text-green-500" />
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center text-white font-bold text-lg">
                  {ride.delivererName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{ride.delivererName}</p>
                  <p className="text-xs text-slate-500">Entregador</p>
                </div>
              </div>

              {ride.delivererPhone && (
                <a
                  href={whatsappLink(ride.delivererPhone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-xl text-sm font-bold transition-colors mb-3"
                >
                  <FaWhatsapp className="w-4 h-4" />
                  Chamar Entregador no WhatsApp
                </a>
              )}
            </>
          )}

          <button onClick={onViewRoute} className="w-full py-2.5 bg-secondary text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-cyan-600 active:scale-[0.98] transition-colors">
            <FaMapMarkedAlt className="w-4 h-4" />Ver rota completa
          </button>
          <button onClick={onCancel} className="mt-2 w-full py-2 bg-red-500 hover:bg-red-600 active:scale-[0.98] text-white rounded-xl text-sm font-bold transition-colors">
            Cancelar corrida
          </button>
        </div>
      )}

      {ride.confirmationCode && ride.status === 'in_transit' && (
        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
          <p className="text-xs text-amber-700 font-semibold">Código de Confirmação</p>
          <p className="text-2xl font-black text-amber-600 tracking-widest">{ride.confirmationCode}</p>
        </div>
      )}

      {ride.status === 'delivered' && (
        <button onClick={onRate} className="mt-3 w-full py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98]">
          <FaStar className="w-4 h-4" />Avalie o Entregador
        </button>
      )}
    </div>
  );
}

export function ClientDashboard() {
  const { currentUser, rides, setView, clearSession, setRides } = useAppStore();
  const [isLoading, setIsLoading]                     = useState(true);
  const [activeTab, setActiveTab]                     = useState<'active' | 'history'>('active');
  const [ratingModal, setRatingModal]                 = useState<string | null>(null);
  const [selectedRating, setSelectedRating]           = useState(0);
  const [feedbackText, setFeedbackText]               = useState('');
  const [showFeedback, setShowFeedback]               = useState(false);
  const [showThankYou, setShowThankYou]               = useState(false);
  const [cancelConfirmId, setCancelConfirmId]         = useState<string | null>(null);
  const [cancelStep, setCancelStep]                   = useState<'confirm' | 'reason'>('confirm');
  const [cancelReason, setCancelReason]               = useState('');
  const [cancelError, setCancelError]                 = useState('');
  const [confirmCodeModalId, setConfirmCodeModalId]   = useState<string | null>(null);
  const [codeInput, setCodeInput]                     = useState('');
  const [showCancelThankYou, setShowCancelThankYou]   = useState(false);
  const rideStatusRef = useRef<Record<string, string>>({});
  const unsubRef      = useRef<Record<string, () => void>>({});
  const promptedRef   = useRef<Record<string, boolean>>({});
  const toast         = useToast();

  useEffect(() => {
    if (!currentUser) return;
    let mounted = true;
    (async () => {
      try {
        setIsLoading(true);
        const result = await fetchRidesByUser(currentUser.id, 'CLIENT');
        if (!mounted) return;
        setRides(result);
        result.forEach((r) => { rideStatusRef.current[r.id] = r.status; });
        result
          .filter((r) => r.status === 'accepted' || r.status === 'in_transit')
          .forEach((r) => {
            const unsub = subscribeToRide(r.id, (updated) => {
              if (!updated) return;
              const current   = useAppStore.getState().rides;
              const oldStatus = rideStatusRef.current[updated.id];
              if (oldStatus && oldStatus !== updated.status) sendDeliveryStatusNotification(updated.status);
              if (updated.status === 'delivered' && updated.clientId === currentUser.id) {
                if (!promptedRef.current[updated.id]) {
                  setConfirmCodeModalId(updated.id);
                  promptedRef.current[updated.id] = true;
                }
              }
              rideStatusRef.current[updated.id] = updated.status;
              setRides(current.map((p) => (p.id === updated.id ? updated : p)));
              if (updated.status === 'delivered' || updated.status === 'cancelled') {
                unsubRef.current[updated.id]?.();
                delete unsubRef.current[updated.id];
              }
            });
            unsubRef.current[r.id] = unsub;
          });
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
      Object.values(unsubRef.current).forEach((u) => u());
      unsubRef.current = {};
    };
  }, [currentUser, setRides]);

  useEffect(() => {
    const open = cancelConfirmId || confirmCodeModalId || ratingModal || showCancelThankYou || showThankYou;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    document.body.style.overflow             = open ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; };
  }, [cancelConfirmId, confirmCodeModalId, ratingModal, showCancelThankYou, showThankYou]);

  if (!currentUser) return null;

  const handleCancelRide = (rideId: string) => {
    setCancelConfirmId(rideId); setCancelStep('confirm'); setCancelReason(''); setCancelError('');
  };

  const confirmCancelRide = async (rideId: string) => {
    if (cancelReason.trim().length < 10) { setCancelError('Descreva o motivo (mínimo 10 caracteres)'); return; }
    try {
      await updateRideStatus(rideId, 'cancelled');
      try { await createComplaint(rideId, currentUser.id, cancelReason.trim()); } catch {}
      setCancelConfirmId(null); setCancelStep('confirm'); setCancelReason('');
      setShowCancelThankYou(true);
      toast('Obrigado pelo feedback!', 'success');
    } catch {}
  };

  const myRides      = rides.filter((r) => r.clientId === currentUser.id);
  const activeRides  = myRides.filter((r) => ['pending','accepted','in_transit'].includes(r.status));
  const historyRides = myRides.filter((r) => ['delivered','cancelled'].includes(r.status));
  const displayRides = activeTab === 'active' ? activeRides : historyRides;

  const closeRating = () => { setRatingModal(null); setSelectedRating(0); setShowFeedback(false); setFeedbackText(''); };

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <div className="bg-gradient-to-r from-primary to-orange-600 px-6 pt-6 pb-10 text-white">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-sm opacity-80">Olá,</p>
            <h1 className="text-2xl font-black">{currentUser.fullName}</h1>
          </div>
          <button onClick={() => { clearSession(); setView('landing'); }} aria-label="Sair"
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 active:bg-white/40 transition-colors">
            <FaSignOutAlt className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pt-6 space-y-4">
        <button onClick={() => setView('create-ride')}
          className="w-full bg-gradient-to-r from-primary to-orange-600 text-white font-black py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 hover:shadow-xl active:scale-[0.98] transition-all">
          <FaPlusCircle className="w-5 h-5" />SOLICITAR ENTREGA
        </button>

        <div className="flex gap-2">
          {(['active','history'] as const).map((t) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-5 py-2 rounded-xl font-bold transition-all text-sm ${activeTab === t ? 'bg-gradient-to-r from-primary to-orange-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-200'}`}>
              {t === 'active' ? `Ativos${activeRides.length > 0 ? ` (${activeRides.length})` : ''}` : `Histórico${historyRides.length > 0 ? ` (${historyRides.length})` : ''}`}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
            <FaBicycle className="w-14 h-14 mx-auto mb-3 text-slate-300" />
            <p className="text-slate-500 font-semibold">Buscando suas corridas...</p>
          </div>
        ) : displayRides.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
            <FaBicycle className="w-14 h-14 mx-auto mb-3 text-slate-300" />
            <p className="text-slate-500 font-semibold">{activeTab === 'active' ? 'Nenhuma corrida ativa' : 'Nenhum pedido no histórico'}</p>
            {activeTab === 'active' && <p className="text-sm text-slate-400 mt-1">Crie sua primeira corrida acima!</p>}
          </div>
        ) : (
          <div className="space-y-3">
            {displayRides.map((ride) => (
              <RideCard key={ride.id} ride={ride}
                onCancel={() => handleCancelRide(ride.id)}
                onRate={() => setRatingModal(ride.id)}
                onViewRoute={() => openClientRouteView(ride.origin, ride.destination)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal: Código de confirmação */}
      {confirmCodeModalId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[80]">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-black text-slate-900 mb-2 text-center">Seu pedido chegou!</h3>
            <p className="text-sm text-slate-500 text-center mb-4">Insira os 4 dígitos do entregador</p>
            <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="0000" maxLength={4}
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-center text-2xl font-black tracking-widest mb-4 focus:border-primary outline-none" />
            <div className="flex gap-2">
              <button onClick={async () => {
                const ride = rides.find((r) => r.id === confirmCodeModalId);
                if (!ride) return;
                if (codeInput.trim() === String(ride.confirmationCode)) {
                  try { await updateRideStatus(confirmCodeModalId, 'completed'); setConfirmCodeModalId(null); setCodeInput(''); setRatingModal(ride.id); }
                  catch { toast('Erro ao confirmar', 'error'); }
                } else { toast('Código incorreto', 'error'); }
              }} className="flex-1 py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold">Confirmar</button>
              <button onClick={() => { setConfirmCodeModalId(null); setCodeInput(''); }} className="px-5 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Avaliação */}
      {ratingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          {!showFeedback ? (
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
              <h3 className="text-2xl font-black text-slate-900 mb-2 text-center">Avalie o Entregador</h3>
              <p className="text-slate-500 text-center mb-6 text-sm">Como foi sua experiência?</p>
              <div className="flex justify-center gap-2 mb-6">
                {[1,2,3,4,5].map((star) => (
                  <button key={star} onClick={() => setSelectedRating(star)} className="transition-transform hover:scale-110 active:scale-95">
                    <FaStar className={`w-9 h-9 ${star <= selectedRating ? (selectedRating <= 3 ? 'text-red-400' : 'text-yellow-400') : 'text-slate-200'}`} />
                  </button>
                ))}
              </div>
              {selectedRating > 0 && (
                <div className="flex gap-2">
                  <button onClick={async () => {
                    if (selectedRating <= 3) { setShowFeedback(true); return; }
                    const ride = rides.find((r) => r.id === ratingModal);
                    try {
                      if (ride?.delivererId) await createRating({ rideId: ratingModal!, clientId: currentUser.id, delivererId: ride.delivererId, score: selectedRating, comment: null });
                      setShowThankYou(true);
                    } catch { toast('Erro ao enviar', 'error'); }
                    closeRating();
                  }} className="flex-1 py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold">
                    {selectedRating >= 4 ? '✓ Confirmar' : 'Continuar'}
                  </button>
                  <button onClick={closeRating} className="px-5 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold">Cancelar</button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
              <h3 className="text-xl font-black text-slate-900 mb-3 text-center">O que aconteceu?</h3>
              <textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} placeholder="Conte-nos o motivo..." className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl resize-none focus:border-primary outline-none mb-4" rows={4} />
              <div className="flex gap-2">
                <button onClick={async () => {
                  if (!feedbackText.trim()) return;
                  const ride = rides.find((r) => r.id === ratingModal);
                  try {
                    if (ride?.delivererId) await createRating({ rideId: ratingModal!, clientId: currentUser.id, delivererId: ride.delivererId, score: selectedRating, comment: feedbackText.trim() });
                    toast('Avaliação enviada!', 'success');
                  } catch { toast('Erro', 'error'); }
                  closeRating();
                }} disabled={!feedbackText.trim()} className="flex-1 py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold disabled:opacity-50">Enviar</button>
                <button onClick={() => setShowFeedback(false)} className="px-5 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold">Voltar</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Obrigado avaliação */}
      {showThankYou && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center">
            <FaThumbsUp className="w-12 h-12 text-primary mx-auto mb-4" />
            <h3 className="text-2xl font-black text-slate-900 mb-2">Obrigado!</h3>
            <p className="text-slate-500 mb-6 text-sm">Sua avaliação foi enviada.</p>
            <button onClick={() => { setShowThankYou(false); closeRating(); }} className="w-full py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold">Fechar</button>
          </div>
        </div>
      )}

      {/* Modal: Obrigado cancelamento */}
      {showCancelThankYou && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[80]">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center">
            <FaThumbsUp className="w-12 h-12 text-primary mx-auto mb-4" />
            <h3 className="text-2xl font-black text-slate-900 mb-2">Feedback enviado!</h3>
            <p className="text-slate-500 mb-6 text-sm">Vamos avaliar e entrar em contato.</p>
            <button onClick={() => setShowCancelThankYou(false)} className="w-full py-3 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl font-bold">Fechar</button>
          </div>
        </div>
      )}

      {/* Modal: Cancelamento */}
      {cancelConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            {cancelStep === 'confirm' ? (
              <div className="text-center">
                <FaQuestionCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-xl font-black text-slate-900 mb-5">Cancelar esta corrida?</h3>
                <div className="space-y-2">
                  <button onClick={() => setCancelStep('reason')} className="w-full py-3 bg-red-500 text-white rounded-xl font-bold active:scale-[0.98]">Sim, cancelar</button>
                  <button onClick={() => setCancelConfirmId(null)} className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-bold active:scale-[0.98]">Não, voltar</button>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-black text-slate-900 mb-3">Qual o motivo?</h3>
                <textarea value={cancelReason} onChange={(e) => { setCancelReason(e.target.value); if (cancelError) setCancelError(''); }}
                  placeholder="Descreva o motivo (mín. 10 caracteres)..." className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl resize-none focus:border-primary outline-none mb-2" rows={4} />
                {cancelError && <p className="text-sm text-red-500 mb-2">{cancelError}</p>}
                <div className="flex gap-2">
                  <button onClick={() => confirmCancelRide(cancelConfirmId)} disabled={cancelReason.trim().length < 10}
                    className="flex-1 py-3 bg-primary text-white rounded-xl font-bold disabled:opacity-50 active:scale-[0.98]">Enviar</button>
                  <button onClick={() => setCancelStep('confirm')} className="px-5 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold">Voltar</button>
                </div>
              </div>
            )}
          </div>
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