import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Athlete, Profile } from './types';
import { registerPushToken } from './notifications';

type AuthState = {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  /** The athlete's own roster row (athletes only). */
  athlete: Athlete | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  loading: true,
  session: null,
  profile: null,
  athlete: null,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [athlete, setAthlete] = useState<Athlete | null>(null);

  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      setAthlete(null);
      return;
    }
    // Links the login to a roster row if the coach added this email after signup.
    await supabase.rpc('claim_athlete_invite');
    const { data: p } = await supabase.from('profiles').select('*').eq('id', s.user.id).single();
    setProfile((p as Profile) ?? null);
    if (p?.role === 'athlete') {
      const { data: a } = await supabase.from('athletes').select('*').eq('user_id', s.user.id).maybeSingle();
      setAthlete((a as Athlete) ?? null);
    } else {
      setAthlete(null);
    }
    registerPushToken(s.user.id).catch(() => {});
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await load(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // Don't await Supabase calls inside this callback.
        setTimeout(() => load(s), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const refresh = useCallback(() => load(session), [load, session]);
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return (
    <AuthContext.Provider value={{ loading, session, profile, athlete, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
