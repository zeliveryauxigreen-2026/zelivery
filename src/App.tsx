import { useAppStore } from './store';
import { Landing } from './components/Landing';
import { Login } from './components/Login';
import { DelivererRegister } from './components/DelivererRegister';
import { CreateRide } from './components/CreateRide';
import { ClientDashboard } from './components/ClientDashboard';
import { DelivererDashboard } from './components/DelivererDashboard';
import { AdminDashboard } from './components/AdminDashboard';

function App() {
  const view = useAppStore((s) => s.view);

  switch (view) {
    case 'login':
      return <Login />;
    case 'register':
      return <DelivererRegister />;
    case 'client-dashboard':
      return <ClientDashboard />;
    case 'create-ride':
      return <CreateRide />;
    case 'deliverer-dashboard':
      return <DelivererDashboard />;
    case 'admin-dashboard':
      return <AdminDashboard />;
    default:
      return <Landing />;
  }
}

export default App;
