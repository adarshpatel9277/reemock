'use client';

import { createContext, useContext } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wrench } from 'lucide-react';
import { DEFAULT_SITE_SETTINGS } from '@/lib/siteSettingsDefaults';
import { useAuth } from '@/context/AuthContext';
import { isAdminOrOwner } from '@/lib/rbac';

const SiteSettingsContext = createContext(DEFAULT_SITE_SETTINGS);

export function useSiteSettings() {
  return useContext(SiteSettingsContext) || DEFAULT_SITE_SETTINGS;
}

const BYPASS_MAINTENANCE_PREFIXES = [
  '/login',
  '/signup',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/callback',
  '/admin',
];

export default function SiteSettingsProvider({
  settings = DEFAULT_SITE_SETTINGS,
  isAdmin = false,
  children,
}) {
  const pathname = usePathname() || '/';
  const { role } = useAuth();
  const inMaintenance = Boolean(settings?.feature_flags?.maintenance_mode);
  const effectiveIsAdmin = isAdmin || (inMaintenance && isAdminOrOwner(role));
  const bypass =
    effectiveIsAdmin ||
    BYPASS_MAINTENANCE_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );

  return (
    <SiteSettingsContext.Provider value={settings}>
      {inMaintenance && !bypass ? (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#F3F8FF] via-white to-[#EEF5FF] px-4 text-center text-[#0E1324]">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-orange-50 text-[#FF6B00]">
              <Wrench className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-2xl font-extrabold text-[#0E1324]">
              {settings.site_name} is Upgrading
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              We are performing scheduled maintenance to make your mock test
              experience faster. We will be back shortly.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0E1324] hover:bg-slate-100"
              >
                Admin Sign In
              </Link>
            </div>
          </div>
        </div>
      ) : (
        children
      )}
    </SiteSettingsContext.Provider>
  );
}
