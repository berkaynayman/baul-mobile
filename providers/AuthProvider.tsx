import { baulApi } from '@/api/baulApi';
import type { AccountMe } from '@/api/types';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { createContext, useContext, useEffect, useState } from 'react';

interface AuthContextValue {
  session: Session | null;
  account: AccountMe | null;
  isInitializing: boolean;
  isAccountLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const qc = useQueryClient();

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        setSession(data.session);
        setIsInitializing(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        qc.clear();
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [qc]);

  const {
    data: account = null,
    isLoading: isAccountLoading,
    refetch,
  } = useQuery({
    queryKey: ['me', session?.user.id],
    queryFn: baulApi.getMe,
    enabled: Boolean(session?.access_token),
  });

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return { needsEmailVerification: !data.session };
  };

  const signOut = async () => {
    // Phase 4: disable Android push installation before signing out
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    qc.clear();
  };

  const refreshAccount = async () => {
    await refetch();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        account,
        isInitializing,
        isAccountLoading,
        signIn,
        signUp,
        signOut,
        refreshAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
