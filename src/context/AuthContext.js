'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createClient } from '@/lib/supabase/client';

const EMPTY_ACCESS_STATE = {
  authenticated: false,
  isTrialActive: false,
  trialExpired: false,
  trialBannerDismissed: false,
  hoursLeft: 0,
  minutesLeft: 0,
  label: '',
  activePassKeys: [],
};

const AuthContext = createContext({
  user: null,
  profile: null,
  role: null,
  streak: { streakDays: 0, completedToday: false },
  memoryRescueDueCount: 0,
  accessState: null,
  activePassKeys: [],
  isTrialActive: false,
  loading: true,
  refreshAuth: async () => null,
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    profile: null,
    role: null,
    streak: { streakDays: 0, completedToday: false },
    memoryRescueDueCount: 0,
    accessState: null,
    loading: true,
  });

  const inFlightRef = useRef(null);
  const fetchedForUserRef = useRef(null);

  const resetSignedOut = useCallback(() => {
    fetchedForUserRef.current = null;
    setState({
      user: null,
      profile: null,
      role: null,
      streak: { streakDays: 0, completedToday: false },
      memoryRescueDueCount: 0,
      accessState: EMPTY_ACCESS_STATE,
      loading: false,
    });
  }, []);

  // Single deduplicated fetch per session returning access state, minimal profile, and streak.
  const refreshAuth = useCallback(async ({ force = false } = {}) => {
    if (inFlightRef.current && !force) {
      return inFlightRef.current;
    }

    const promise = (async () => {
      try {
        const res = await fetch('/api/access/me', { cache: 'no-store' });
        if (!res.ok) return null;
        const data = await res.json();

        if (!data?.authenticated) {
          resetSignedOut();
          return data;
        }

        const {
          profile = null,
          streak = { streakDays: 0, completedToday: false },
          memoryRescueDueCount = 0,
          user = null,
          ...accessOnly
        } = data;

        const role = profile?.role
          ? String(profile.role).trim().toLowerCase()
          : accessOnly.isAdmin
            ? 'admin'
            : null;

        fetchedForUserRef.current = accessOnly.userId || user?.id || null;
        setState({
          user: user || (accessOnly.userId ? { id: accessOnly.userId } : null),
          profile,
          role,
          streak: streak || { streakDays: 0, completedToday: false },
          memoryRescueDueCount: Number(memoryRescueDueCount) || 0,
          accessState: accessOnly,
          loading: false,
        });
        return data;
      } catch {
        setState((prev) => ({ ...prev, loading: false }));
        return null;
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = promise;
    return promise;
  }, [resetSignedOut]);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const sessionUser = data?.session?.user ?? null;
        if (!sessionUser?.id) {
          resetSignedOut();
          return;
        }
        setState((prev) => ({
          ...prev,
          user: prev.user || {
            id: sessionUser.id,
            email: sessionUser.email || '',
            user_metadata: sessionUser.user_metadata || {},
          },
        }));
        if (fetchedForUserRef.current !== sessionUser.id) {
          refreshAuth();
        }
      })
      .catch(() => {
        if (active) resetSignedOut();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        resetSignedOut();
        return;
      }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const uid = session?.user?.id || null;
        if (!uid) {
          resetSignedOut();
          return;
        }
        if (event === 'USER_UPDATED' || fetchedForUserRef.current !== uid) {
          refreshAuth({ force: event === 'USER_UPDATED' });
        }
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [refreshAuth, resetSignedOut]);

  const value = useMemo(
    () => ({
      ...state,
      activePassKeys: Array.isArray(state.accessState?.activePassKeys)
        ? state.accessState.activePassKeys
        : [],
      isTrialActive: Boolean(state.accessState?.isTrialActive),
      refreshAuth,
    }),
    [state, refreshAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
