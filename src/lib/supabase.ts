import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

let _supabase: any = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
	_supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);
} else {
	// Export a proxy that throws a helpful error if any method is accessed.
	const handler: ProxyHandler<any> = {
		get() {
			return () => {
				throw new Error('Supabase client not initialized. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or enable USE_MOCK in src/config/integrations.ts');
			};
		},
	};
	_supabase = new Proxy({}, handler);
}

export const supabase = _supabase as ReturnType<typeof createClient<Database>>;
