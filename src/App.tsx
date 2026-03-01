import { useEffect, useRef } from 'react';
import { useAppStore } from './store';
import { Landing } from './components/Landing';
import { Login, ClientLogin, ClientRegister, DelivererRegister, PendingApproval } from './components/auth';
import { CreateRide, ClientDashboard, RideStatusPage } from './components/client';
import { DelivererDashboard, Earnings } from './components/deliverer';
import { PaymentScreenWrapper } from './components/payment/PaymentScreenWrapper';
import { getCurrentSession } from './services/auth.service';
import { requestNotificationPermission } from './services/notifications';
import { supabase } from './lib/supabase';
import { USE_MOCK } from './config/integrations';

function App() {
  const view           = useAppStore((s) => s.view);
  const currentUser    = useAppStore((s) => s.currentUser);
  const isLoading      = useAppStore((s) => s.isLoading);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const setView        = useAppStore((s) => s.setView);
  const setIsLoading   = useAppStore((s) => s.setIsLoading);

  const initialLoadDone = useRef(false);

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
          setView(user.role === 'CLIENT' ? 'client-dashboard' : 'deliverer-dashboard');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
          initialLoadDone.current = true;
        }
      }
    })();

    let sub: any = null;
    if (!USE_MOCK && supabase?.auth && typeof supabase.auth.onAuthStateChange === 'function') {
      sub = supabase.auth.onAuthStateChange((_event: string, session: any) => {
        if (!mounted || !initialLoadDone.current) return;
        // Bloqueia redirect durante fluxos de registro onde a role
        // foi setada manualmente antes do banco ser atualizado
        if (useAppStore.getState().suppressAuthRedirect) return;
        if (session?.user) {
          getCurrentSession().then((u) => {
            if (!u || !mounted) return;
            setCurrentUser(u);
            setView(u.role === 'CLIENT' ? 'client-dashboard' : 'deliverer-dashboard');
          });
        } else {
          useAppStore.getState().clearSession();
        }
      });
    }

    return () => {
      mounted = false;
      try { sub?.data?.subscription?.unsubscribe?.(); } catch { /* ignore */ }
    };
  }, []);

  // Splash
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FF6B35' }}>
        <svg className="w-16 h-16 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
          <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      </div>
    );
  }

  if (currentUser?.role === 'DELIVERER' && !currentUser.approved) {
    return <PendingApproval phone={currentUser.phone} />;
  }

  const isClient    = currentUser?.role === 'CLIENT';
  const isDeliverer = currentUser?.role === 'DELIVERER';

  const clientGuard    = (el: JSX.Element) => isClient    ? el : <Landing />;
  const delivererGuard = (el: JSX.Element) => isDeliverer ? el : <Landing />;

  switch (view) {
    case 'login':           return <Login />;
    case 'client-login':    return <ClientLogin />;
    case 'client-register': return <ClientRegister />;
    case 'register':        return <DelivererRegister />;

    case 'client-dashboard': return clientGuard(<ClientDashboard />);
    case 'create-ride':      return clientGuard(<CreateRide />);
    case 'ride-tracking':    return clientGuard(<RideStatusPage />);
    case 'payment':          return clientGuard(<PaymentScreenWrapper />);

    case 'deliverer-dashboard':
    case 'available-rides':
    case 'active-delivery':  return delivererGuard(<DelivererDashboard />);
    case 'earnings':         return delivererGuard(<Earnings />);

    case 'profile':
      if (isClient)    return <ClientDashboard />;
      if (isDeliverer) return <DelivererDashboard />;
      return <Landing />;

    default:
      return <Landing />;
  }
}

export default App;