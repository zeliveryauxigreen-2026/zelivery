import { useEffect, useState } from 'react';
import { useAppStore } from './store';
import { Landing } from './components/Landing';
import { Login, ClientLogin, ClientRegister, DelivererRegister, PendingApproval } from './components/auth';
import { CreateRide, ClientDashboard, RideStatusPage } from './components/client';
import { DelivererDashboard, Earnings } from './components/deliverer';
import { PaymentScreen } from './components/payment/PaymentScreen';
import { getCurrentSession } from './services/auth.service';
import { requestNotificationPermission } from './services/notifications';
import { supabase } from './lib/supabase';
import { USE_MOCK } from './config/integrations';
import { Spinner } from './components/ui/Spinner';
import type { Ride } from './types/rides.types';

// Wrapper para PaymentScreen que busca dados da corrida
function PaymentScreenWrapper() {
  const { currentRideId, setView } = useAppStore();
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentRideId) {
      setView('client-dashboard');
      return;
    }
    supabase
      .from('rides')
      .select('*')
      .eq('id', currentRideId)
      .single()
      .then(({ data }) => {
        if (data) setRide(data);
        else setView('client-dashboard');
      })
      .finally(() => setLoading(false));
  }, [currentRideId, setView]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Spinner size="lg" text="Carregando..." />
      </div>
    );
  }

  if (!ride) {
    return <Landing />;
  }

  return (
    <PaymentScreen
      ride={ride}
      onPaymentComplete={() => {
        setView('ride-tracking');
      }}
    />
  );
}

function App() {
  const view = useAppStore((s) => s.view);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const setView = useAppStore((s) => s.setView);
  const setIsLoading = useAppStore((s) => s.setIsLoading);
  const isLoading = useAppStore((s) => s.isLoading);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setIsLoading(true);
        await requestNotificationPermission();
        const user = await getCurrentSession();
        if (!mounted) return;
        if (user) {
          setCurrentUser(user);
          if (user.role === 'CLIENT') setView('client-dashboard');
          else if (user.role === 'DELIVERER') setView('deliverer-dashboard');
          else setView('landing'); // ADMIN vai para landing
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();

    // Attach auth listener only when running against Supabase client
    let sub: any = null;
    if (!USE_MOCK && supabase?.auth && typeof supabase.auth.onAuthStateChange === 'function') {
      sub = supabase.auth.onAuthStateChange((_event: string, session: any) => {
        if (!mounted) return;
        if (session?.user) {
          // refresh current user
          getCurrentSession().then((u) => {
            if (u) {
              setCurrentUser(u);
              if (u.role === 'CLIENT') setView('client-dashboard');
              else if (u.role === 'DELIVERER') setView('deliverer-dashboard');
              else setView('landing'); // ADMIN vai para landing
            }
          })
        } else {
          useAppStore.getState().clearSession();
          setView('landing');
        }
      });
    }

    return () => {
      mounted = false;
      try {
        sub?.subscription?.unsubscribe?.();
      } catch {
        // ignore
      }
    };
  }, [setCurrentUser, setView]);

  if (isLoading)
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FF6B35' }}>
        <svg className="w-16 h-16 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4"></circle>
          <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
      </div>
    );

  // Se entregador não está aprovado, mostrar tela de espera
  const currentUser = useAppStore.getState().currentUser;
  if (currentUser && currentUser.role === 'DELIVERER' && !currentUser.approved) {
    return <PendingApproval phone={currentUser.phone} />;
  }

  switch (view) {
    case 'login':
      return <Login />;
    case 'client-login':
      return <ClientLogin />;
    case 'client-register':
      return <ClientRegister />;
    case 'register':
      return <DelivererRegister />;
    case 'client-dashboard': {
      const currentUser = useAppStore.getState().currentUser;
      if (currentUser && currentUser.role !== 'CLIENT') {
        setView(currentUser.role === 'DELIVERER' ? 'deliverer-dashboard' : 'landing');
        return <Landing />;
      }
      return <ClientDashboard />;
    }
    case 'create-ride': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'CLIENT') {
        setView('landing');
        return <Landing />;
      }
      return <CreateRide />;
    }
    case 'ride-tracking': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'CLIENT') {
        setView('landing');
        return <Landing />;
      }
      return <RideStatusPage />;
    }
    case 'deliverer-dashboard': {
      const currentUser = useAppStore.getState().currentUser;
      if (currentUser && currentUser.role !== 'DELIVERER') {
        setView(currentUser.role === 'CLIENT' ? 'client-dashboard' : 'landing');
        return <Landing />;
      }
      return <DelivererDashboard />;
    }

    case 'active-delivery': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'DELIVERER') {
        setView('landing');
        return <Landing />;
      }
      return <DelivererDashboard />;
    }

    case 'available-rides': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'DELIVERER') {
        setView('landing');
        return <Landing />;
      }
      return <DelivererDashboard />;
    }

    case 'profile':
      return <Landing />; // TODO: implementar ProfilePage

    case 'payment': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'CLIENT') {
        setView('landing');
        return <Landing />;
      }
      return <PaymentScreenWrapper />;
    }

    case 'earnings': {
      const currentUser = useAppStore.getState().currentUser;
      if (!currentUser || currentUser.role !== 'DELIVERER') {
        setView('landing');
        return <Landing />;
      }
      return <Earnings />;
    }

    default:
      return <Landing />;
  }
}

export default App;
