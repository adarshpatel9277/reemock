'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import PaywallModal from '@/components/PaywallModal';
import { useAuth } from '@/context/AuthContext';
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
  const { accessState, loading, refreshAuth } = useAuth();
  const [paywall, setPaywall] = useState({
    isOpen: false,
    requiredPassKey: null,
    targetTitle: '',
  });

  const refreshAccess = useCallback(async () => {
    return refreshAuth({ force: true });
  }, [refreshAuth]);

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
      if (!href) return 'blocked';
      // Avoid falsely blocking while initial access state is still loading; server gates backstop every test route.
      if (loading && !accessState) {
        router.push(href);
        return 'navigated';
      }

      if (!accessState?.authenticated) {
        router.push(`/login?next=${encodeURIComponent(href)}`);
        return 'navigated';
      }

      const decision = canAccessTargetOrAny(accessState, requiredPassKey);
      if (decision.allowed) {
        router.push(href);
        return 'navigated';
      }

      openPaywall({ requiredPassKey, targetTitle });
      return 'paywall';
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
