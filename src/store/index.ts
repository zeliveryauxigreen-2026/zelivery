import { create } from 'zustand';
import type { User, Ride, AppView } from '../types';
import { MOCK_USERS, MOCK_RIDES, MOCK_PASSWORDS } from '../services/mockData';

interface AppState {
  // Navigation
  view: AppView;
  setView: (view: AppView) => void;

  // Auth
  currentUser: User | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;

  // Rides
  rides: Ride[];
  addRide: (ride: Ride) => void;
  updateRide: (id: string, updates: Partial<Ride>) => void;

  // Admin
  users: User[];
  approveDeliverer: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  view: 'landing',
  setView: (view) => set({ view }),

  currentUser: null,
  login: (email, password) => {
    // Secret admin access: email='admin', password='1234'
    if (email === 'admin' && password === '1234') {
      const adminUser = MOCK_USERS.find((u) => u.role === 'ADMIN');
      if (adminUser) {
        set({ currentUser: adminUser, view: 'admin-dashboard' });
        return true;
      }
    }

    const user = MOCK_USERS.find((u) => u.email === email);
    if (user && MOCK_PASSWORDS[email] === password) {
      set({ currentUser: user });
      // Navigate to appropriate dashboard
      if (user.role === 'CLIENT') set({ view: 'client-dashboard' });
      else if (user.role === 'DELIVERER') set({ view: 'deliverer-dashboard' });
      else if (user.role === 'ADMIN') set({ view: 'admin-dashboard' });
      return true;
    }
    return false;
  },
  logout: () => set({ currentUser: null, view: 'landing' }),

  rides: [...MOCK_RIDES],
  addRide: (ride) => set((state) => ({ rides: [ride, ...state.rides] })),
  updateRide: (id, updates) =>
    set((state) => ({
      rides: state.rides.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    })),

  users: [...MOCK_USERS],
  approveDeliverer: (id) =>
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, approved: true } : u
      ),
    })),
}));
