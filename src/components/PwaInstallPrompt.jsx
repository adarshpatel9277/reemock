'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Smartphone, X } from 'lucide-react';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function PwaInstallPrompt() {
  const pathname = usePathname();
  const settings = useSiteSettings();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    function handleBeforeInstallPrompt(e) {
      try {
        if (window.localStorage.getItem('nullmock_pwa_dismissed') === '1') {
          return;
        }
      } catch {
        // Ignore storage errors
      }
      e.preventDefault();
      setDeferredPrompt(e);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // Ignore prompt errors
    } finally {
      setDeferredPrompt(null);
      setInstalling(false);
    }
  }

  function handleDismiss() {
    try {
      window.localStorage.setItem('nullmock_pwa_dismissed', '1');
    } catch {
      // Ignore storage errors
    }
    setDeferredPrompt(null);
  }

  if (!deferredPrompt || pathname?.startsWith('/test/')) {
    return null;
  }

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex max-w-xs items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[var(--brand-accent,#FF6B00)]">
        <Smartphone className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[#0E1324]">
          Install {settings.site_name || 'ReeMock'} App
        </p>
        <p className="truncate text-[11px] text-slate-500">
          Fast 1-tap access on home screen
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        disabled={installing}
        style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{installing ? '...' : 'Install'}</span>
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss install prompt"
        className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-[#0E1324]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
