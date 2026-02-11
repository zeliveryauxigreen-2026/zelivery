import type { User, Ride } from '../types';

// Mock users
export const MOCK_USERS: User[] = [
  {
    id: 'client-1',
    email: 'cliente@zelivery.com',
    role: 'CLIENT',
    fullName: 'Maria Silva',
    phone: '(63) 99999-1111',
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 'deliverer-1',
    email: 'entregador@zelivery.com',
    role: 'DELIVERER',
    fullName: 'João Bike',
    phone: '(63) 99999-2222',
    approved: true,
    balance: 245.80,
    createdAt: '2026-01-10T08:00:00Z',
  },
  {
    id: 'deliverer-2',
    email: 'novo@zelivery.com',
    role: 'DELIVERER',
    fullName: 'Carlos Pedal',
    phone: '(63) 99999-3333',
    approved: false,
    balance: 0,
    createdAt: '2026-02-05T14:00:00Z',
  },
  {
    id: 'admin-1',
    email: 'admin@zelivery.com',
    role: 'ADMIN',
    fullName: 'Administrador',
    phone: '(63) 99999-0000',
    createdAt: '2026-01-01T00:00:00Z',
  },
];

// Mock rides
export const MOCK_RIDES: Ride[] = [
  {
    id: 'ride-1',
    clientId: 'client-1',
    clientName: 'Maria Silva',
    clientPhone: '(63) 99999-1111',
    delivererId: 'deliverer-1',
    delivererName: 'João Bike',
    delivererPhone: '(63) 99999-2222',
    origin: 'Rua das Flores, 123, Centro',
    destination: 'Av. Filadélfia, 456, Vila Baiana',
    cargoType: 'Comida',
    description: 'Pizza G Calabresa',
    distance: 4.2,
    duration: 17,
    value: 28.56,
    delivererEarnings: 24.28,
    platformFee: 4.28,
    status: 'delivered',
    confirmationCode: '7291',
    createdAt: '2026-02-09T18:30:00Z',
  },
  {
    id: 'ride-2',
    clientId: 'client-1',
    clientName: 'Maria Silva',
    clientPhone: '(63) 99999-1111',
    origin: 'Av. Cônego João Lima, 789',
    destination: 'Rua 13 de Maio, 321',
    cargoType: 'Documentos',
    distance: 2.1,
    duration: 9,
    value: 10.25,
    delivererEarnings: 8.71,
    platformFee: 1.54,
    status: 'pending',
    createdAt: '2026-02-10T01:00:00Z',
  },
];

// Login passwords (mock)
export const MOCK_PASSWORDS: Record<string, string> = {
  'cliente@zelivery.com': '123456',
  'entregador@zelivery.com': '123456',
  'admin@zelivery.com': '123456',
};
