import { supabase } from '../lib/supabase';
import { USE_MOCK } from '../config/integrations';
import type { User } from '../types';

const MOCK_CREDENTIALS = {
  'cliente@zelivery.com': '123456',
  'entregador@zelivery.com': '123456',
  'admin': '1234',
  'admin@zelivery.com': '1234',
};

const MOCK_USERS: Record<string, User> = {
  'cliente@zelivery.com': {
    id: 'user-cliente-1',
    email: 'cliente@zelivery.com',
    role: 'CLIENT',
    fullName: 'João Cliente',
    phone: '(63) 99999-1111',
    createdAt: new Date().toISOString(),
  },
  'entregador@zelivery.com': {
    id: 'user-deliverer-1',
    email: 'entregador@zelivery.com',
    role: 'DELIVERER',
    fullName: 'Maria Entregadora',
    phone: '(63) 99999-2222',
    approved: true,
    balance: 0,
    createdAt: new Date().toISOString(),
  },
  'admin': {
    id: 'user-admin-1',
    email: 'admin',
    role: 'ADMIN',
    fullName: 'Admin Zelivery',
    phone: '(63) 99999-0000',
    createdAt: new Date().toISOString(),
  },
  'admin@zelivery.com': {
    id: 'user-admin-1',
    email: 'admin@zelivery.com',
    role: 'ADMIN',
    fullName: 'Admin Zelivery',
    phone: '(63) 99999-0000',
    createdAt: new Date().toISOString(),
  },
};

export async function loginUser(email: string, password: string): Promise<User> {
  if (USE_MOCK) {
    const normalizedEmail = email.toLowerCase().trim();
    if (MOCK_CREDENTIALS[normalizedEmail as keyof typeof MOCK_CREDENTIALS] === password) {
      const user = MOCK_USERS[normalizedEmail as keyof typeof MOCK_USERS];
      if (user) return user;
    }
    throw new Error('E-mail ou senha incorretos');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Falha ao autenticar');

  // Buscar dados completos da tabela users
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('id, email, full_name, phone, role, approved, avatar_url, address, cpf, bio, completed_orders, work_hours, rating')
    .eq('id', data.user.id)
    .single();

  if (userError || !userData) {
    throw new Error('Usuário não encontrado na base de dados');
  }

  const ud: any = userData;
  return {
    id: ud.id,
    email: ud.email,
    role: ud.role,
    fullName: ud.full_name,
    phone: ud.phone || '',
    approved: ud.approved,
    balance: ud.balance,
    createdAt: ud.created_at,
  };
}

// Rate limit tracking: max 1 signup per email every 5 seconds
const signupAttempts = new Map<string, number>();

function checkSignupRateLimit(email: string): void {
  const lastAttempt = signupAttempts.get(email.toLowerCase());
  const now = Date.now();
  if (lastAttempt && now - lastAttempt < 5000) {
    const waitMs = 5000 - (now - lastAttempt);
    throw new Error(`Por favor, aguarde ${Math.ceil(waitMs / 1000)}s antes de tentar novamente`);
  }
  signupAttempts.set(email.toLowerCase(), now);
}

async function signUpWithRetry(
  email: string,
  password: string,
  options: any,
  maxRetries = 3
) {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await supabase.auth.signUp({
        email,
        password,
        options,
      });
      return result;
    } catch (error: any) {
      lastError = error;
      // Check if it's a rate limit error
      const message = error?.message || '';
      if (message.includes('rate limit') || message.includes('Rate limit')) {
        const waitMs = Math.min(1000 * Math.pow(2, i), 10000); // exponential backoff: 1s, 2s, 4s
        console.warn(`Rate limit hit, retrying in ${waitMs}ms... (attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, waitMs));
      } else {
        throw error;
      }
    }
  }
  throw lastError;
}

export async function registerClient(data: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
}): Promise<User> {
  if (USE_MOCK) {
    const newUser: User = {
      id: `user-client-${Date.now()}`,
      email: data.email,
      role: 'CLIENT',
      fullName: data.fullName,
      phone: data.phone,
      createdAt: new Date().toISOString(),
    };
    return newUser;
  }

  checkSignupRateLimit(data.email);

  const { data: authData, error: authError } = await signUpWithRetry(
    data.email,
    data.password,
    {
      data: {
        fullName: data.fullName,
        phone: data.phone,
      },
    }
  );

  if (authError) {
    console.error('Supabase signUp error (registerClient):', authError);
    throw new Error(authError.message || JSON.stringify(authError));
  }
  if (!authData.user) throw new Error('Falha ao registrar usuário');

  // Inserir na tabela users
  const { error: insertError } = await supabase.from('users').insert([
    {
      id: authData.user.id,
      email: authData.user.email,
      role: 'CLIENT',
      full_name: data.fullName,
      phone: data.phone,
      approved: false,
      balance: 0,
    },
  ] as any);

  if (insertError) throw new Error(insertError.message);

  return {
    id: authData.user.id,
    email: authData.user.email!,
    role: 'CLIENT',
    fullName: data.fullName,
    phone: data.phone,
    createdAt: authData.user.created_at,
  };
}

export async function registerDeliverer(data: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  cpf: string;
  document: string;
}): Promise<User> {
  if (USE_MOCK) {
    const newUser: User = {
      id: `user-deliverer-${Date.now()}`,
      email: data.email,
      role: 'DELIVERER',
      fullName: data.fullName,
      phone: data.phone,
      approved: false,
      balance: 0,
      createdAt: new Date().toISOString(),
    };
    return newUser;
  }

  checkSignupRateLimit(data.email);

  const { data: authData, error: authError } = await signUpWithRetry(
    data.email,
    data.password,
    {
      data: {
        fullName: data.fullName,
        phone: data.phone,
        cpf: data.cpf,
        document: data.document,
      },
    }
  );

  if (authError) {
    console.error('Supabase signUp error (registerDeliverer):', authError);
    throw new Error(authError.message || JSON.stringify(authError));
  }
  if (!authData.user) throw new Error('Falha ao registrar entregador');

  // Inserir na tabela users
  const { error: insertError } = await supabase.from('users').insert([
    {
      id: authData.user.id,
      email: authData.user.email,
      role: 'DELIVERER',
      full_name: data.fullName,
      phone: data.phone,
      approved: false,
      balance: 0,
    },
  ] as any);

  if (insertError) throw new Error(insertError.message);

  return {
    id: authData.user.id,
    email: authData.user.email!,
    role: 'DELIVERER',
    fullName: data.fullName,
    phone: data.phone,
    approved: false,
    balance: 0,
    createdAt: authData.user.created_at,
  };
}

export async function logoutUser(): Promise<void> {
  if (!USE_MOCK) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }
}

export async function getCurrentSession(): Promise<User | null> {
  if (USE_MOCK) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return null;

  // Buscar dados completos da tabela users
  const { data: userData, error } = await supabase
    .from('users')
    .select('id, email, full_name, phone, role, approved, avatar_url, address, cpf, bio, completed_orders, work_hours, rating')
    .eq('id', data.session.user.id)
    .single();

  if (error || !userData) return null;
  const ud: any = userData;
  return {
    id: ud.id,
    email: ud.email,
    role: ud.role,
    fullName: ud.full_name,
    phone: ud.phone || '',
    approved: ud.approved,
    balance: ud.balance,
    createdAt: ud.created_at,
  };
}
