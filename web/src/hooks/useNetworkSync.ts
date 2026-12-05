import { useEffect } from 'react';
import { getCurrentSession, mapSupabaseUser } from '@/services/authService';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import { useAppStore } from '@/stores/useAppStore';

export function useNetworkSync(): void {
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const syncNow = useAppStore((s) => s.syncNow);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);
  const authMode = useAppStore((s) => s.authMode);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    void getCurrentSession().then((session) => {
      if (session?.user) {
        const mapped = mapSupabaseUser(session.user);
        void setAuthenticatedUser(mapped);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const mapped = mapSupabaseUser(session?.user ?? null);
      void setAuthenticatedUser(mapped);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [setAuthenticatedUser]);

  useEffect(() => {
    const handleOnline = () => {
      if (authMode === 'authenticated') {
        void syncNow();
      }
    };
    const handleOffline = () => {
      if (authMode === 'authenticated') {
        setSyncStatus('offline');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [authMode, syncNow, setSyncStatus]);
}
