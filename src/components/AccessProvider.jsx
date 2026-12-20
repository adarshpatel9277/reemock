'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import PaywallModal from '@/components/PaywallModal';
import { canAccessTargetOrAny } from '@/lib/pass-access';

const AccessContext = createContext({
  accessState: null,
  loading: true,
  refreshAccess: async () => null,
  openPaywall: () => {},
  checkAndNavigate: () => {},
});

export function useAccess() {
  return useContext(AccessContext);
}

export default function AccessProvider({
  children,
  passPlans = [],
  upiId = '',
  upiPayeeName = 'ReeMock',
}) {
  const router = useRouter();
  const [accessState, setAccessState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState({
    isOpen: false,
    requiredPassKey: null,
    targetTitle: '',
  });

  const refreshAccess = useCallback(async () => {
    try {
      const res = await fetch('/api/access/me', { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      setAccessState(data);
      return data;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAccess();
  }, [refreshAccess]);

  const openPaywall = useCallback(({ requiredPassKey = null, targetTitle = '' } = {}) => {
    setPaywall({
      isOpen: true,
      requiredPassKey: requiredPassKey || null,
      targetTitle: String(targetTitle || ''),
    });
  }, []);

  const closePaywall = useCallback(() => {
    setPaywall((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const checkAndNavigate = useCallback(
    ({ requiredPassKey = null, targetTitle = '', href }) => {
      if (!href) return;
      // Avoid falsely blocking while initial access state is still loading; server gates backstop every test route.
      if (loading && !accessState) {
        router.push(href);
        return;
      }

      if (!accessState?.authenticated) {
        router.push(`/login?next=${encodeURIComponent(href)}`);
        return;
      }

      const decision = canAccessTargetOrAny(accessState, requiredPassKey);
      if (decision.allowed) {
        router.push(href);
        return;
      }

      openPaywall({ requiredPassKey, targetTitle });
    },
    [accessState, loading, openPaywall, router]
  );

  const value = useMemo(
    () => ({
      accessState,
      loading,
      refreshAccess,
      openPaywall,
      checkAndNavigate,
    }),
    [accessState, loading, refreshAccess, openPaywall, checkAndNavigate]
  );

  return (
    <AccessContext.Provider value={value}>
      {children}
      <PaywallModal
        isOpen={paywall.isOpen}
        onClose={closePaywall}
        requiredPassKey={paywall.requiredPassKey}
        targetTitle={paywall.targetTitle}
        passPlans={passPlans}
        upiId={upiId}
        upiPayeeName={upiPayeeName}
        onUnlocked={() => {
          refreshAccess();
        }}
      />
    </AccessContext.Provider>
  );
}
