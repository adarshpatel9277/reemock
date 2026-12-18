'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { exitFullscreenSafely } from '@/lib/fullscreen';

const ALLOWED_FULLSCREEN_PREFIXES = [
  '/test/',
  '/practice',
  '/battle',
  '/memory-rescue',
];

function isAllowedFullscreenRoute(pathname) {
  if (!pathname) return false;
  // Result pages live under /test/[testId]/result/[attemptId] and must always exit fullscreen.
  if (pathname.includes('/result/')) return false;
  return ALLOWED_FULLSCREEN_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
}

export default function FullscreenGuard() {
  const pathname = usePathname();

  useEffect(() => {
    if (!isAllowedFullscreenRoute(pathname)) {
      exitFullscreenSafely();
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handlePopState() {
      if (!isAllowedFullscreenRoute(window.location.pathname)) {
        exitFullscreenSafely();
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  return null;
}
