'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import StreakCapsule from '@/components/StreakCapsule';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { getRoleDisplayLabel, isStaffRole } from '@/lib/rbac';

export default function NavbarClient({
  isLoggedIn = false,
  role = null,
  streakDays = 0,
  streakCompletedToday = false,
}) {
  const pathname = usePathname();
  const settings = useSiteSettings();
  const [mobileOpen, setMobileOpen] = useState(false);

  const flags = settings.feature_flags || {};
  const isStaff = isStaffRole(role);

  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    if (mobileOpen) setMobileOpen(false);
  }

  const navLinkClass = (active) =>
    `inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 border-b-2 px-1 py-1.5 text-sm font-medium transition ${
      active
        ? 'border-[var(--brand-accent,#FF6B00)] font-semibold text-[#0E1324]'
        : 'border-transparent text-slate-600 hover:text-[#0E1324]'
    }`;

  const mobileLinkClass = (active, accent = false) =>
    `rounded-lg px-3 py-2 transition ${
      active
        ? 'bg-orange-50 font-semibold text-[#FF6B00]'
        : accent
          ? 'font-semibold text-[#FF6B00] hover:bg-orange-50'
          : 'hover:bg-[#F8FAFC]'
    }`;

  const navItems = [
    { href: '/batches', label: 'Batches', show: true },
    {
      href: '/leaderboard',
      label: 'Leaderboard',
      show: flags.leaderboard_enabled !== false,
    },
    { href: '/speed-maths', label: 'Speed Maths', show: true },
    { href: '/typing-test', label: 'Typing Test', show: true },
    {
      href: '/dashboard',
      label: 'Dashboard',
      show: isLoggedIn,
      isDashboard: true,
    },
  ].filter((item) => item.show);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <ReeMockLogo href="/" />

        {/* Desktop Nav — Single-line auth-aware links */}
        <nav className="hidden items-center gap-4 md:flex lg:gap-6">
          {navItems.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(active)}
              >
                {item.isDashboard && (
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#FF6B00]" />
                )}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isLoggedIn ? (
            <div className="flex items-center gap-2.5">
              {isStaff && (
                <Link
                  href="/admin"
                  prefetch={true}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#FF6B00] transition hover:bg-orange-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{getRoleDisplayLabel(role)}</span>
                </Link>
              )}
              <StreakCapsule
                initialStreak={streakDays}
                initialCompletedToday={streakCompletedToday}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                prefetch={true}
                onClick={() => setMobileOpen(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00]/60 hover:bg-orange-50"
              >
                <User className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>Sign In</span>
              </Link>
              <Link
                href="/signup"
                prefetch={true}
                onClick={() => setMobileOpen(false)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FF6B00] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#EA580C]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Header Actions */}
        <div className="flex items-center gap-2 md:hidden">
          {isLoggedIn ? (
            <StreakCapsule
              compact
              initialStreak={streakDays}
              initialCompletedToday={streakCompletedToday}
            />
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full bg-[#0E1324] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <User className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-200 p-1.5 text-[#0E1324] hover:bg-[#F8FAFC]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="grid gap-1.5 text-sm font-medium text-[#0E1324]">
            {navItems.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => setMobileOpen(false)}
                  className={mobileLinkClass(active, Boolean(item.isDashboard))}
                >
                  {item.label}
                </Link>
              );
            })}

            {isLoggedIn ? (
              <>
                <div className="my-1 h-px bg-slate-200" />
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 font-semibold hover:bg-[#F8FAFC]"
                >
                  My Profile
                </Link>
                {isStaff && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-orange-50 px-3 py-2 font-semibold text-[#FF6B00]"
                  >
                    {getRoleDisplayLabel(role)} Panel
                  </Link>
                )}
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-center text-xs font-semibold text-[#0E1324]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full bg-[#FF6B00] px-4 py-2 text-center text-xs font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
