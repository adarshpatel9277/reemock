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

const EMPTY_STREAK = { streakDays: 0, completedToday: false };
const REFRESH_COOLDOWN_MS = 60_000;

const AuthContext = createContext({
  user: null,
  profile: null,
  role: null,
  streak: EMPTY_STREAK,
  memoryRescueDueCount: 0,
  accessState: null,
  activePassKeys: [],
  isTrialActive: false,
  loading: true,
  refreshUser: async () => null,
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
    streak: EMPTY_STREAK,
    memoryRescueDueCount: 0,
    accessState: null,
    loading: true,
  });

  const mountedRef = useRef(true);
  const inFlightRef = useRef(null);
  const fetchedUserIdRef = useRef(null);
  const rejectedUserIdRef = useRef(null);
  const lastFetchAtRef = useRef(0);

  const resetSignedOut = useCallback(() => {
    fetchedUserIdRef.current = null;
    rejectedUserIdRef.current = null;
    lastFetchAtRef.current = 0;
    if (!mountedRef.current) return;
    setState((prev) => {
      if (
        prev.user === null &&
        prev.profile === null &&
        prev.role === null &&
        prev.accessState === EMPTY_ACCESS_STATE &&
        prev.loading === false
      ) {
        return prev;
      }
      return {
        user: null,
        profile: null,
        role: null,
        streak: EMPTY_STREAK,
        memoryRescueDueCount: 0,
        accessState: EMPTY_ACCESS_STATE,
        loading: false,
      };
    });
  }, []);

  const loadUserData = useCallback(
    async (userId = null, { force = false } = {}) => {
      const targetId = userId ? String(userId) : null;

      if (!force) {
        if (inFlightRef.current) {
          return inFlightRef.current;
        }
        if (targetId && fetchedUserIdRef.current === targetId) {
          return null;
        }
        if (targetId && rejectedUserIdRef.current === targetId) {
          return null;
        }
        if (
          lastFetchAtRef.current &&
          Date.now() - lastFetchAtRef.current < REFRESH_COOLDOWN_MS &&
          fetchedUserIdRef.current === targetId
        ) {
          return null;
        }
      } else if (inFlightRef.current) {
        return inFlightRef.current;
      }

      // Mark synchronously before awaiting so concurrent getSession/onAuthStateChange cannot double-fire.
      if (targetId) {
        fetchedUserIdRef.current = targetId;
      }
      lastFetchAtRef.current = Date.now();

      const promise = (async () => {
        try {
          const res = await fetch('/api/access/me', { cache: 'no-store' });
          if (!res.ok) {
            if (targetId) rejectedUserIdRef.current = targetId;
            if (mountedRef.current) {
              setState((prev) => (prev.loading ? { ...prev, loading: false } : prev));
            }
            return null;
          }

          const data = await res.json();
          if (!data?.authenticated) {
            // Remember rejected stale cookie ID so duplicate auth events never loop against /api/access/me.
            const rejectedId = targetId || fetchedUserIdRef.current;
            resetSignedOut();
            if (rejectedId) rejectedUserIdRef.current = rejectedId;
            return data;
          }

          const {
            profile = null,
            streak = EMPTY_STREAK,
            memoryRescueDueCount = 0,
            user = null,
            ...accessOnly
          } = data;

          const resolvedUid = accessOnly.userId || user?.id || targetId || null;
          const resolvedRole = profile?.role
            ? String(profile.role).trim().toLowerCase()
            : accessOnly.isAdmin
              ? 'admin'
              : null;

          fetchedUserIdRef.current = resolvedUid;
          rejectedUserIdRef.current = null;

          if (mountedRef.current) {
            setState({
              user: user || (resolvedUid ? { id: resolvedUid } : null),
              profile,
              role: resolvedRole,
              streak: streak || EMPTY_STREAK,
              memoryRescueDueCount: Number(memoryRescueDueCount) || 0,
              accessState: accessOnly,
              loading: false,
            });
          }
          return data;
        } catch {
          if (targetId) rejectedUserIdRef.current = targetId;
          if (mountedRef.current) {
            setState((prev) => (prev.loading ? { ...prev, loading: false } : prev));
          }
          return null;
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = promise;
      return promise;
    },
    [resetSignedOut]
  );

  // Stable callbacks kept inside refs so children using refreshUser/refreshAuth never re-run effects.
  const loadUserDataRef = useRef(loadUserData);
  const resetSignedOutRef = useRef(resetSignedOut);

  useEffect(() => {
    loadUserDataRef.current = loadUserData;
    resetSignedOutRef.current = resetSignedOut;
  });

  const refreshUser = useCallback(async ({ force = true } = {}) => {
    const uid = fetchedUserIdRef.current || null;
    if (force) {
      rejectedUserIdRef.current = null;
    }
    return loadUserDataRef.current(uid, { force });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mountedRef.current) return;
        const sessionUserId = data?.session?.user?.id || null;
        if (!sessionUserId) {
          resetSignedOutRef.current();
          return;
        }
        loadUserDataRef.current(sessionUserId);
      })
      .catch(() => {
        if (mountedRef.current) resetSignedOutRef.current();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mountedRef.current) return;
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
        return;
      }
      if (event === 'SIGNED_OUT') {
        resetSignedOutRef.current();
        return;
      }
      const uid = session?.user?.id || null;
      if (!uid) {
        resetSignedOutRef.current();
        return;
      }
      if (event === 'SIGNED_IN') {
        if (
          fetchedUserIdRef.current !== uid &&
          rejectedUserIdRef.current !== uid
        ) {
          loadUserDataRef.current(uid);
        }
        return;
      }
      if (event === 'USER_UPDATED') {
        if (
          Date.now() - lastFetchAtRef.current >= REFRESH_COOLDOWN_MS &&
          !inFlightRef.current
        ) {
          loadUserDataRef.current(uid, { force: true });
        }
      }
    });

    return () => {
      mountedRef.current = false;
      subscription?.unsubscribe();
    };
  }, []);

  const activePassKeys = useMemo(
    () =>
      Array.isArray(state.accessState?.activePassKeys)
        ? state.accessState.activePassKeys
        : [],
    [state.accessState]
  );

  const isTrialActive = Boolean(state.accessState?.isTrialActive);

  const value = useMemo(
    () => ({
      user: state.user,
      profile: state.profile,
      role: state.role,
      streak: state.streak,
      memoryRescueDueCount: state.memoryRescueDueCount,
      accessState: state.accessState,
      activePassKeys,
      isTrialActive,
      loading: state.loading,
      refreshUser,
      refreshAuth: refreshUser,
    }),
    [state, activePassKeys, isTrialActive, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
