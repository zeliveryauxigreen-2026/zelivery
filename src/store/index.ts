import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Ride, AppView } from '../types';

interface AppState {
  // Navigation
  view: AppView;
  setView: (view: AppView) => void;

  // Auth
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  clearSession: () => void;

  // Rides
  rides: Ride[];
  setRides: (rides: Ride[]) => void;
  addRide: (ride: Ride) => void;
  updateRide: (id: string, updates: Partial<Ride>) => void;
  currentRideId: string | null;
  setCurrentRideId: (id: string | null) => void;

  // Loading
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: 'landing',
      setView: (view) => set({ view }),

      currentUser: null,
      setCurrentUser: (user) => set({ currentUser: user }),
      clearSession: () => set({ currentUser: null, view: 'landing', rides: [] }),

      rides: [],
      setRides: (rides) => set({ rides }),
      addRide: (ride) => set((state) => ({ rides: [ride, ...state.rides] })),
      updateRide: (id, updates) =>
        set((state) => ({
          rides: state.rides.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        })),
      currentRideId: null,
      setCurrentRideId: (id) => set({ currentRideId: id }),

      isLoading: false,
      setIsLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'zelivery-store',
      partialize: (state) => ({
        currentUser: state.currentUser,
        rides: state.rides,
      }),
    }
  )
);
