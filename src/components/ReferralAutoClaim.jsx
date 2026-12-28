'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function ReferralAutoClaim({
  userId: userIdProp,
  alreadyReferred: alreadyReferredProp,
}) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const userId = userIdProp || user?.id || null;
  const alreadyReferred =
    typeof alreadyReferredProp === 'boolean'
      ? alreadyReferredProp
      : Boolean(profile?.referred_by);

  useEffect(() => {
    if (!userId || alreadyReferred) return;

    let pendingCode = null;
    try {
      pendingCode = window.localStorage.getItem('nullmock_ref_code');
    } catch {
      pendingCode = null;
    }

    if (!pendingCode) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/referrals/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refCode: pendingCode }),
        });
        try {
          window.localStorage.removeItem('nullmock_ref_code');
        } catch {
          // Ignore storage error
        }
        if (!cancelled && res.ok) {
          router.refresh();
        }
      } catch {
        // Keep silent if offline
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, alreadyReferred, router]);

  return null;
}
