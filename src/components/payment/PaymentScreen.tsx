import { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { createPaymentPreference } from '../../services/payment.service';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { formatCurrency } from '../../utils/formatters';
import type { Ride } from '../../types/rides.types';
import toast from 'react-hot-toast';

interface PaymentScreenProps {
  ride: Ride;
  onPaymentComplete: () => void;
}

export function PaymentScreen({ ride, onPaymentComplete }: PaymentScreenProps) {
  const { setView } = useAppStore();
  const mpConfigured = !!import.meta.env.VITE_MP_PUBLIC_KEY;

  const [loading, setLoading]           = useState(mpConfigured); // só carrega se MP configurado
  const [checkoutUrl, setCheckoutUrl]   = useState<string | null>(null);
  const [sandboxUrl, setSandboxUrl]     = useState<string | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'completed' | 'failed'>('pending');

  // Ref para cleanup do setTimeout
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Todos os hooks ANTES de qualquer return condicional
  useEffect(() => {
    if (!mpConfigured) return; // guard interno, não return de componente
    initPayment();
  }, []);

  useEffect(() => {
    const params    = new URLSearchParams(window.location.search);
    const payment   = params.get('payment');
    const rideParam = params.get('ride');

    if (payment === 'success' && rideParam === ride.id) {
      window.history.replaceState({}, '', window.location.pathname);
      setPaymentStatus('completed');
      toast.success('Pagamento recebido! Entregador será alocado em breve.');
      redirectTimer.current = setTimeout(() => onPaymentComplete(), 2000);
    } else if (payment === 'failure' && rideParam === ride.id) {
      window.history.replaceState({}, '', window.location.pathname);
      setPaymentStatus('failed');
      toast.error('Pagamento não confirmado. Tente novamente.');
    }

    // Cleanup do timer se componente desmontar antes dos 2s
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, [ride.id, onPaymentComplete]);

  const initPayment = async () => {
    try {
      setLoading(true);
      const { data: userData } = await supabase.auth.getUser();
      const email = userData.user?.email ?? 'cliente@zelivery.com';

      const intent = await createPaymentPreference(
        ride.id,
        ride.value,
        email,
        // camelCase correto conforme tipo Ride mapeado
        `Entrega Zelivery — ${ride.cargo_type} → ${ride.destination}`
      );

      setSandboxUrl(intent.sandboxUrl ?? null);
      setCheckoutUrl(intent.checkoutUrl ?? null);
      setError(null);
    } catch (err) {
      console.error('Payment error:', err);
      setError('Não foi possível iniciar o pagamento. Tente novamente.');
      toast.error('Erro ao preparar pagamento');
    } finally {
      setLoading(false);
    }
  };

  // Return condicional APÓS todos os hooks
  if (!mpConfigured) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto flex flex-col items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔧</div>
          <h2 className="text-white font-black text-2xl mb-3">Pagamento em configuração</h2>
          <p className="text-slate-400 text-sm mb-8">
            O sistema de pagamento está sendo configurado. Em breve estará disponível!
          </p>
          <Button variant="primary" size="lg" onClick={() => {
            toast.success('Corrida criada! Entregador será alocado em breve.');
            onPaymentComplete();
          }}>
            Continuar sem pagamento →
          </Button>
          <button onClick={() => setView('client-dashboard')}
            className="w-full mt-4 text-slate-500 hover:text-slate-400 active:opacity-70 text-sm py-3 transition-colors">
            Voltar
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Preparando pagamento..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <button onClick={() => setView('client-dashboard')}
        className="text-slate-400 hover:text-white active:opacity-70 transition-colors mb-4 inline-block">
        ← Voltar
      </button>

      <h1 className="text-2xl font-black text-white mb-2">💳 Pagamento</h1>
      <p className="text-slate-400 text-sm mb-6">Escolha como pagar sua entrega</p>

      {/* Resumo */}
      <div className="bg-slate-800 rounded-2xl p-4 mb-6">
        <p className="text-slate-400 text-sm mb-1">Valor total</p>
        <p className="text-[#FF6B35] font-black text-4xl">{formatCurrency(ride.value)}</p>
        <p className="text-slate-500 text-xs mt-2">
          {ride.cargo_type} → {ride.destination}
        </p>
      </div>

      {/* Selos */}
      <div className="flex items-center justify-center gap-4 mb-6 bg-slate-800/50 rounded-xl p-3 flex-wrap">
        <span className="text-slate-400 text-xs">🔒 Pagamento seguro</span>
        <span className="text-slate-400 text-xs">🏦 Mercado Pago</span>
        <span className="text-slate-400 text-xs">✅ Pix + Cartão</span>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4 text-center">
          <p className="text-red-400 text-sm">{error}</p>
          <button onClick={initPayment}
            className="text-red-400 underline text-sm mt-2 hover:text-red-300 active:opacity-70">
            Tentar novamente
          </button>
        </div>
      ) : paymentStatus === 'completed' ? (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-4 text-center">
          <p className="text-green-400 text-sm">✅ Pagamento confirmado!</p>
          <p className="text-green-400/70 text-xs mt-2">Redirecionando em breve...</p>
        </div>
      ) : paymentStatus === 'failed' ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4 text-center">
          <p className="text-red-400 text-sm">❌ Pagamento não confirmado. Tente novamente.</p>
          <button onClick={initPayment}
            className="text-red-400 underline text-sm mt-2 hover:text-red-300 active:opacity-70">
            Tentar novamente
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sandboxUrl ? (
            <>
              <Button variant="primary" size="lg"
                onClick={() => window.open(sandboxUrl, '_blank')}>
                💳 Pagar com Cartão ou Pix (Teste)
              </Button>
              <p className="text-center text-slate-400 text-xs">Ambiente de testes do Mercado Pago</p>
            </>
          ) : (
            <>
              <Button variant="primary" size="lg"
                onClick={() => checkoutUrl && window.open(checkoutUrl, '_blank')}>
                💳 Pagar com Cartão ou Pix
              </Button>
              <p className="text-center text-slate-500 text-xs">
                Você será redirecionado para o ambiente seguro do Mercado Pago
              </p>
            </>
          )}
        </div>
      )}

      <button onClick={() => setView('client-dashboard')}
        className="w-full mt-6 text-slate-500 hover:text-slate-400 active:opacity-70 text-sm py-3 transition-colors">
        Cancelar e voltar
      </button>
    </div>
  );
}