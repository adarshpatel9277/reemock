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
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import StreakCapsule from '@/components/StreakCapsule';
import SlideNavDrawer from '@/components/SlideNavDrawer';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { useAuth } from '@/context/AuthContext';
import { getRoleDisplayLabel, isStaffRole } from '@/lib/rbac';

export default function NavbarClient({
  useClientAuth = false,
  isLoggedIn: isLoggedInProp = false,
  role: roleProp = null,
  streakDays: streakDaysProp = 0,
  streakCompletedToday: streakCompletedTodayProp = false,
  userName: userNameProp = '',
  avatarUrl: avatarUrlProp = '',
  targetExam: targetExamProp = '',
  memoryRescueDueCount: memoryRescueDueCountProp = 0,
}) {
  const pathname = usePathname();
  const settings = useSiteSettings();
  const auth = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(pathname);

  const authLoading = useClientAuth && auth.loading;
  const isLoggedIn = useClientAuth ? Boolean(auth.user) : isLoggedInProp;
  const role = useClientAuth ? auth.role : roleProp;
  const streakDays = useClientAuth
    ? Number(auth.streak?.streakDays) || 0
    : streakDaysProp;
  const streakCompletedToday = useClientAuth
    ? Boolean(auth.streak?.completedToday)
    : streakCompletedTodayProp;
  const userName = useClientAuth
    ? auth.profile?.full_name ||
      auth.user?.user_metadata?.full_name ||
      auth.user?.user_metadata?.name ||
      auth.user?.email?.split('@')[0] ||
      ''
    : userNameProp;
  const avatarUrl = useClientAuth
    ? auth.profile?.avatar_url ||
      auth.user?.user_metadata?.avatar_url ||
      auth.user?.user_metadata?.picture ||
      ''
    : avatarUrlProp;
  const targetExam = useClientAuth
    ? auth.profile?.target_exam || ''
    : targetExamProp;
  const memoryRescueDueCount = useClientAuth
    ? auth.memoryRescueDueCount || 0
    : memoryRescueDueCountProp;

  if (prevPath !== pathname) {
    setPrevPath(pathname);
    if (mobileOpen) setMobileOpen(false);
  }

  const flags = settings.feature_flags || {};
  const isStaff = isStaffRole(role);

  const navLinkClass = (active) =>
    `inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 border-b-2 px-1 py-1.5 text-sm font-medium transition ${
      active
        ? 'border-[var(--brand-accent,#FF6B00)] font-semibold text-[#0E1324]'
        : 'border-transparent text-slate-600 hover:text-[#0E1324]'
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
    <>
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        {/* Desktop Top Navbar (100% unchanged on lg+) */}
        <div className="mx-auto hidden max-w-7xl items-center justify-between gap-4 px-6 py-3 lg:flex">
          <ReeMockLogo href="/" />

          <nav className="flex items-center gap-6">
            {navItems.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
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

          <div className="flex items-center gap-2.5">
            {authLoading ? (
              <div className="flex items-center gap-2" aria-hidden="true">
                <div className="h-8 w-[84px] animate-pulse rounded-md bg-gray-200/80" />
                <div className="h-8 w-[108px] animate-pulse rounded-md bg-gray-200/80" />
              </div>
            ) : isLoggedIn ? (
              <div className="flex items-center gap-2.5">
                {isStaff && (
                  <Link
                    href="/admin"
                    prefetch={false}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#FF6B00] transition hover:bg-orange-100"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{getRoleDisplayLabel(role)}</span>
                  </Link>
                )}
                <StreakCapsule
                  initialStreak={streakDays}
                  initialCompletedToday={streakCompletedToday}
                />
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white p-2 text-[#0E1324] transition hover:bg-[#F8FAFC]"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  prefetch={false}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00]/60 hover:bg-orange-50"
                >
                  <User className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/signup"
                  prefetch={false}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#FF6B00] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#EA580C]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Top Navbar (< lg only: non-overlapping Flexbox row) */}
        <div className="flex h-14 w-full min-w-0 items-center justify-between gap-2 px-3 sm:px-4 lg:hidden">
          <div className="flex min-w-0 shrink-0 items-center">
            <ReeMockLogo href="/" size="sm" />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {authLoading ? (
              <div
                aria-hidden="true"
                className="h-8 w-[64px] shrink-0 animate-pulse rounded-md bg-gray-200/80"
              />
            ) : isLoggedIn ? (
              <StreakCapsule
                compact
                initialStreak={streakDays}
                initialCompletedToday={streakCompletedToday}
              />
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00]/60"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#0E1324] transition hover:bg-[#F8FAFC]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Right-to-Left Slide-Out Drawer (Unified Desktop & Mobile) */}
      <SlideNavDrawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        isLoggedIn={isLoggedIn}
        authLoading={authLoading}
        role={role}
        userName={userName}
        avatarUrl={avatarUrl}
        targetExam={targetExam}
        memoryRescueDueCount={memoryRescueDueCount}
      />
    </>
  );
}
