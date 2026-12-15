'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function TopNavProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const currentKey = searchStr ? `${pathname}?${searchStr}` : pathname;

  const currentKeyRef = useRef(currentKey);
  const barRef = useRef(null);
  const activeRef = useRef(false);
  const timersRef = useRef([]);

  useEffect(() => {
    currentKeyRef.current = currentKey;
  }, [currentKey]);

  useEffect(() => {
    function clearTimers() {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    }

    function finishProgress() {
      clearTimers();
      const bar = barRef.current;
      if (!activeRef.current || !bar) return;
      activeRef.current = false;
      bar.style.transition = 'width 160ms ease-out, opacity 220ms ease 120ms';
      bar.style.width = '100%';
      bar.style.opacity = '0';
      const resetId = setTimeout(() => {
        if (!activeRef.current && barRef.current) {
          barRef.current.style.transition = 'none';
          barRef.current.style.width = '0%';
        }
      }, 380);
      timersRef.current.push(resetId);
    }

    function startProgress() {
      clearTimers();
      const bar = barRef.current;
      activeRef.current = true;
      if (!bar) return;

      bar.style.transition = 'none';
      bar.style.width = '14%';
      bar.style.opacity = '1';
      void bar.offsetWidth;

      bar.style.transition =
        'width 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease';
      bar.style.width = '68%';

      timersRef.current.push(
        setTimeout(() => {
          if (activeRef.current && barRef.current) {
            barRef.current.style.transition = 'width 1400ms ease-out';
            barRef.current.style.width = '88%';
          }
        }, 680)
      );

      timersRef.current.push(setTimeout(finishProgress, 7000));
    }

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

      const anchor = e.target?.closest?.('a[href]');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const nextSearch = nextUrl.searchParams.toString();
        const nextKey = nextSearch
          ? `${nextUrl.pathname}?${nextSearch}`
          : nextUrl.pathname;
        if (nextKey !== currentKeyRef.current) {
          startProgress();
        }
      } catch {
        // Ignore malformed URLs
      }
    }

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    const bar = barRef.current;
    if (!activeRef.current || !bar) return undefined;

    activeRef.current = false;
    bar.style.transition = 'width 160ms ease-out, opacity 220ms ease 120ms';
    bar.style.width = '100%';
    bar.style.opacity = '0';

    const resetId = setTimeout(() => {
      if (!activeRef.current && barRef.current) {
        barRef.current.style.transition = 'none';
        barRef.current.style.width = '0%';
      }
    }, 380);

    return () => clearTimeout(resetId);
  }, [currentKey]);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed left-0 right-0 top-0 z-[9999] h-[3px] overflow-hidden"
    >
      <div
        ref={barRef}
        style={{
          backgroundColor: 'var(--brand-accent, #FF6B00)',
          width: '0%',
          opacity: 0,
        }}
        className="h-full rounded-r-full shadow-[0_0_10px_rgba(255,107,0,0.65)]"
      />
    </div>
  );
}

export default function TopNavProgress() {
  return (
    <Suspense fallback={null}>
      <TopNavProgressInner />
    </Suspense>
  );
}
