import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Ride, AppView } from '../types';

interface AppState {
  view:    AppView;
  setView: (view: AppView) => void;

  currentUser:    User | null;
  setCurrentUser: (user: User | null) => void;
  clearSession:   () => void;

  rides:        Ride[];
  setRides:     (rides: Ride[]) => void;
  addRide:      (ride: Ride) => void;
  updateRide:   (id: string, updates: Partial<Ride>) => void;
  currentRideId:    string | null;
  setCurrentRideId: (id: string | null) => void;

  isLoading:    boolean;
  setIsLoading: (loading: boolean) => void;

  // Flag que bloqueia o onAuthStateChange de sobrescrever currentUser
  // durante fluxos de registro onde a role é setada manualmente
  suppressAuthRedirect: boolean;
  setSuppressAuthRedirect: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view:    'landing',
      setView: (view) => set({ view }),

      currentUser:    null,
      setCurrentUser: (user) => set({ currentUser: user }),
      clearSession:   () => set({ currentUser: null, view: 'landing', rides: [], currentRideId: null }),

      rides:    [],
      setRides: (rides) => set({ rides }),
      addRide:  (ride)  => set(s => ({ rides: [ride, ...s.rides] })),
      updateRide: (id, updates) =>
        set(s => ({ rides: s.rides.map(r => r.id === id ? { ...r, ...updates } : r) })),
      currentRideId:    null,
      setCurrentRideId: (id) => set({ currentRideId: id }),

      isLoading:    false,
      setIsLoading: (loading) => set({ isLoading: loading }),

      suppressAuthRedirect: false,
      setSuppressAuthRedirect: (v) => set({ suppressAuthRedirect: v }),
    }),
    {
      name: 'zelivery-storage',
      partialize: (state) => ({
        currentRideId: state.currentRideId,
      }),
    }
  )
);