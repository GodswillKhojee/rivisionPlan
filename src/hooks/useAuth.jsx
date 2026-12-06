/**
 * Auth context — the single source of truth for the session.
 *
 * On mount it fetches the current user, then subscribes to
 * onAuthStateChange so login/logout anywhere in the app updates every
 * consumer instantly (and the session persists across reloads via
 * localStorage, handled by the Supabase client).
 */
import { createContext, useContext, useEffect, useState } from 'react';
import { getCurrentUser } from '../services/authService';
import { supabase } from '../services/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Initial session check.
    getCurrentUser().then((u) => {
      if (mounted) {
        setUser(u);
        setLoading(false);
      }
    });

    // Keep in sync with sign-in/sign-out events.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) setUser(session?.user ?? null);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
