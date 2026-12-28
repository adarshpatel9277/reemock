'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { isStaffRole } from '@/lib/rbac';

const STORAGE_KEY = 'nullmock_device_token';
const CHECK_THROTTLE_MS = 60_000;

function isStaff(role) {
  return isStaffRole(role);
}

export default function SingleDeviceGuard({ userId: userIdProp, role: roleProp }) {
  const { user, role: authRole } = useAuth();
  const userId = userIdProp || user?.id || null;
  const role = roleProp ?? authRole ?? null;
  const router = useRouter();
  const routerRef = useRef(router);
  const checkingRef = useRef(false);
  const lastCheckRef = useRef(0);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    if (!userId || isStaff(role) || typeof window === 'undefined') {
      return undefined;
    }

    let cancelled = false;

    async function verifyOrClaim(force = false) {
      if (checkingRef.current || cancelled) return;
      const now = Date.now();
      if (!force && lastCheckRef.current && now - lastCheckRef.current < CHECK_THROTTLE_MS) {
        return;
      }
      checkingRef.current = true;
      lastCheckRef.current = now;

      try {
        let localToken = '';
        try {
          localToken = window.localStorage.getItem(STORAGE_KEY) || '';
        } catch {
          return;
        }

        if (!localToken) {
          const res = await fetch('/api/auth/session-lock', {
            method: 'POST',
            cache: 'no-store',
          });
          if (!res.ok || cancelled) return;
          const data = await res.json();
          if (isStaff(data?.role)) return;
          if (data?.token) {
            try {
              window.localStorage.setItem(STORAGE_KEY, data.token);
            } catch {
              // Ignore storage write error
            }
          }
          return;
        }

        const res = await fetch('/api/auth/session-lock', {
          method: 'GET',
          headers: { 'x-device-token': localToken },
          cache: 'no-store',
        });

        if (!res.ok || cancelled) return;
        const data = await res.json();

        if (isStaff(data?.role)) return;

        if (data?.valid === false) {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignore storage clear error
          }
          const supabase = createClient();
          await supabase.auth.signOut();
          if (!cancelled) {
            routerRef.current.replace('/sign-in?reason=another_device');
            routerRef.current.refresh();
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        checkingRef.current = false;
      }
    }

    const handleFocus = () => verifyOrClaim(false);
    verifyOrClaim(true);
    window.addEventListener('focus', handleFocus);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', handleFocus);
    };
  }, [userId, role]);

  return null;
}
