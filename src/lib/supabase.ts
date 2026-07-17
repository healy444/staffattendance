import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const SUPABASE_REQUEST_TIMEOUT_MS = 25_000;

if (!supabaseUrl || !supabaseAnonKey) {
  // Keep this explicit; the app should fail early in development when env is missing.
  // Production deployments must configure these variables in the hosting platform.
  console.warn('Supabase environment variables are not configured.');
}

export const supabase = createClient<Database>(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  global: {
    fetch: async (input, init) => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), SUPABASE_REQUEST_TIMEOUT_MS);

      try {
        return await fetch(input, { ...init, signal: controller.signal });
      } catch (error) {
        if (controller.signal.aborted) {
          throw new Error('Supabase request timed out. Check your internet connection and Supabase project URL.');
        }
        throw error;
      } finally {
        window.clearTimeout(timeout);
      }
    },
  },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
