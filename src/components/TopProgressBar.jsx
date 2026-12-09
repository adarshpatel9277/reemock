'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function ProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentKey = `${pathname}?${searchParams.toString()}`;

  const [activeFromKey, setActiveFromKey] = useState(null);
  const isNavigating = activeFromKey !== null && activeFromKey === currentKey;

  useEffect(() => {
    function handleDocumentClick(e) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const anchor = e.target?.closest?.('a');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const nextKey = `${nextUrl.pathname}?${nextUrl.searchParams.toString()}`;
        const hereKey = `${window.location.pathname}?${window.location.search.replace(/^\?/, '')}`;
        if (nextKey !== hereKey) {
          setActiveFromKey(hereKey);
        }
      } catch {
        // Ignore malformed URLs
      }
    }

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, []);

  useEffect(() => {
    if (!isNavigating) return undefined;
    const timeout = setTimeout(() => {
      setActiveFromKey(null);
    }, 8000);
    return () => clearTimeout(timeout);
  }, [isNavigating]);

  if (!isNavigating) return null;

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed left-0 right-0 top-0 z-50 h-0.5 overflow-hidden bg-indigo-950/50"
    >
      <div className="h-full w-2/3 animate-pulse rounded-r-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
    </div>
  );
}

export default function TopProgressBar() {
  return (
    <Suspense fallback={null}>
      <ProgressBarInner />
    </Suspense>
  );
}
