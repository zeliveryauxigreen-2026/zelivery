import { supabase } from '../lib/supabase';
import { USE_MOCK } from '../config/integrations';
import type { User } from '../types';

// ─── Mock ─────────────────────────────────────────────────────────────────────
const MOCK_USERS: Record<string, User> = {
  'cliente@zelivery.com': {
    id: 'user-cliente-1', email: 'cliente@zelivery.com', role: 'CLIENT',
    fullName: 'João Cliente', phone: '(63) 99999-1111',
    approved: true, balance: 0, createdAt: new Date().toISOString(),
  },
  'entregador@zelivery.com': {
    id: 'user-deliverer-1', email: 'entregador@zelivery.com', role: 'DELIVERER',
    fullName: 'Maria Entregadora', phone: '(63) 99999-2222',
    approved: true, balance: 0, createdAt: new Date().toISOString(),
  },
};
const MOCK_PASSWORDS: Record<string, string> = {
  'cliente@zelivery.com':    '123456',
  'entregador@zelivery.com': '123456',
};

// ─── Converter linha do banco → User ─────────────────────────────────────────
function rowToUser(ud: any): User {
  // console.log removido — não vazar dados de usuário em produção
  return {
    id:        ud.id,
    email:     ud.email,
    role:      ud.role,
    fullName:  ud.full_name      ?? '',
    phone:     ud.phone          ?? '',
    approved:  ud.approved       ?? false,
    balance:   ud.wallet_balance ?? 0,
    createdAt: ud.created_at     ?? new Date().toISOString(),
  };
}

const USER_SELECT = 'id, email, full_name, phone, role, approved, wallet_balance, created_at';

// ─── Rate limit local ─────────────────────────────────────────────────────────
const signupAttempts = new Map<string, number>();
function checkSignupRateLimit(email: string): void {
  const last = signupAttempts.get(email.toLowerCase());
  const now  = Date.now();
  if (last && now - last < 5000) {
    const wait = Math.ceil((5000 - (now - last)) / 1000);
    throw new Error(`Aguarde ${wait}s antes de tentar novamente`);
  }
  signupAttempts.set(email.toLowerCase(), now);
}

// ─── Retry com backoff para rate limit do Supabase ───────────────────────────
async function signUpWithRetry(email: string, password: string, meta: any, retries = 3) {
  let lastError: any;
  for (let i = 0; i < retries; i++) {
    try {
      return await supabase.auth.signUp({ email, password, options: { data: meta } });
    } catch (err: any) {
      lastError = err;
      if (err?.message?.toLowerCase().includes('rate limit')) {
        await new Promise(r => setTimeout(r, Math.min(1000 * 2 ** i, 10000)));
      } else {
        throw err;
      }
    }
  }
  throw lastError;
}

// ─── API pública ──────────────────────────────────────────────────────────────

export async function loginUser(email: string, password: string): Promise<User> {
  if (USE_MOCK) {
    const key = email.toLowerCase().trim();
    if (MOCK_PASSWORDS[key] === password && MOCK_USERS[key]) return MOCK_USERS[key];
    throw new Error('E-mail ou senha incorretos');
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Falha ao autenticar');

  const { data: userData, error: userError } = await supabase
    .from('users').select(USER_SELECT).eq('id', data.user.id).single();

  if (userError || !userData) throw new Error('Usuário não encontrado');
  return rowToUser(userData);
}

// registerClient e registerDeliverer mantidos como alternativa futura
// (atualmente os componentes fazem o fluxo diretamente com supabase.auth.signUp)
export async function registerClient(data: {
  email: string; password: string; fullName: string; phone: string;
}): Promise<User> {
  if (USE_MOCK) {
    return { id: `user-client-${Date.now()}`, email: data.email, role: 'CLIENT',
      fullName: data.fullName, phone: data.phone, approved: true, balance: 0,
      createdAt: new Date().toISOString() };
  }

  checkSignupRateLimit(data.email);
  const { data: authData, error: authError } = await signUpWithRetry(
    data.email, data.password,
    { full_name: data.fullName, phone: data.phone, role: 'CLIENT' }
  );
  if (authError) throw new Error(authError.message);
  if (!authData.user) throw new Error('Falha ao registrar usuário');

  const { error: upsertError } = await (supabase as any).from('users').upsert({
    id: authData.user.id, email: authData.user.email,
    full_name: data.fullName, phone: data.phone,
    role: 'CLIENT', approved: true, wallet_balance: 0,
  }, { onConflict: 'id' });
  if (upsertError) throw new Error(upsertError.message);

  return { id: authData.user.id, email: authData.user.email!, role: 'CLIENT',
    fullName: data.fullName, phone: data.phone, approved: true, balance: 0,
    createdAt: authData.user.created_at };
}

export async function registerDeliverer(data: {
  email: string; password: string; fullName: string; phone: string;
}): Promise<User> {
  if (USE_MOCK) {
    return { id: `user-deliverer-${Date.now()}`, email: data.email, role: 'DELIVERER',
      fullName: data.fullName, phone: data.phone, approved: false, balance: 0,
      createdAt: new Date().toISOString() };
  }

  checkSignupRateLimit(data.email);
  const { data: authData, error: authError } = await signUpWithRetry(
    data.email, data.password,
    { full_name: data.fullName, phone: data.phone, role: 'DELIVERER' }
  );
  if (authError) throw new Error(authError.message);
  if (!authData.user) throw new Error('Falha ao registrar entregador');

  const { error: upsertError } = await (supabase as any).from('users').upsert({
    id: authData.user.id, email: authData.user.email,
    full_name: data.fullName, phone: data.phone,
    role: 'DELIVERER', approved: false,
  }, { onConflict: 'id' });
  if (upsertError) throw new Error(upsertError.message);

  return { id: authData.user.id, email: authData.user.email!, role: 'DELIVERER',
    fullName: data.fullName, phone: data.phone, approved: false, balance: 0,
    createdAt: authData.user.created_at };
}

export async function logoutUser(): Promise<void> {
  if (!USE_MOCK) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }
}

export async function getCurrentSession(): Promise<User | null> {
  if (USE_MOCK) return null;

  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return null;

  const { data: userData, error } = await supabase
    .from('users').select(USER_SELECT).eq('id', data.session.user.id).single();

  if (error || !userData) return null;
  return rowToUser(userData);
}