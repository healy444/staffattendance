import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';
import type { Profile } from '../../types/auth';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  authError: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return value;
}
