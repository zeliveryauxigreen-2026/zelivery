import { useEffect, useState } from 'react';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { PaymentScreen } from './PaymentScreen';
import { Landing } from '../Landing';
import { Spinner } from '../ui/Spinner';
import type { Ride } from '../../types/rides.types';

export function PaymentScreenWrapper() {
  const currentRideId = useAppStore((s) => s.currentRideId);
  const setView       = useAppStore((s) => s.setView);
  const [ride, setRide]       = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentRideId) {
      setView('client-dashboard');
      return;
    }

    // async/await evita o erro de .finally() em PromiseLike
    (async () => {
      try {
        const { data } = await supabase
          .from('rides')
          .select('*')
          .eq('id', currentRideId)
          .single();

        if (data) setRide(data as Ride);
        else setView('client-dashboard');
      } catch {
        setView('client-dashboard');
      } finally {
        setLoading(false);
      }
    })();
  }, [currentRideId, setView]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Carregando pagamento..." />
      </div>
    );
  }

  if (!ride) return <Landing />;

  return (
    <PaymentScreen
      ride={ride}
      onPaymentComplete={() => setView('ride-tracking')}
    />
  );
}