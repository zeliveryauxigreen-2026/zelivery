import { useAppStore } from '../store';
import type { User } from '../types';

export function useAuth() {
  const { currentUser: user, setCurrentUser: setUser, clearSession: clearUser } = useAppStore();

  return {
    user,
    isAuthenticated: !!user,
    isClient: user?.role === 'CLIENT',
    isDeliverer: user?.role === 'DELIVERER',
    isAdmin: user?.role === 'ADMIN',
    setUser,
    clearUser,
  };
}
