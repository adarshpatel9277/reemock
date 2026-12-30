'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  BookX,
  Bookmark,
  Brain,
  Calculator,
  ClipboardList,
  FileText,
  Keyboard,
  LayoutDashboard,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Swords,
  Ticket,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import UserAvatar from '@/components/UserAvatar';
import HoldToSignOutButton from '@/components/HoldToSignOutButton';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { isStaffRole } from '@/lib/rbac';

export default function SlideNavDrawer({
  isOpen,
  onClose,
  isLoggedIn = false,
  authLoading = false,
  role = null,
  userName = '',
  avatarUrl = '',
  targetExam = '',
  memoryRescueDueCount = 0,
}) {
  const pathname = usePathname();
  const settings = useSiteSettings();
  const flags = settings.feature_flags || {};
  const isStaff = isStaffRole(role);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const exploreItems = [
    { href: '/batches', label: 'Batches', Icon: Ticket, show: true },
    {
      href: '/leaderboard',
      label: 'Leaderboard',
      Icon: Trophy,
      show: flags.leaderboard_enabled !== false,
    },
    { href: '/speed-maths', label: 'Speed Maths', Icon: Calculator, show: true },
    {
      href: '/typing-test',
      label: 'Typing Test',
      Icon: Keyboard,
      tag: 'Desktop',
      show: true,
    },
  ].filter((item) => item.show);

  const studyItems = isLoggedIn
    ? [
        { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard, show: true },
        { href: '/analytics', label: 'Analytics', Icon: BarChart3, show: true },
        { href: '/mocks', label: 'Mock Tests', Icon: ClipboardList, show: true },
        {
          href: '/live',
          label: 'Live Tests',
          Icon: Radio,
          show: flags.live_mocks_enabled !== false,
        },
        {
          href: '/daily-quiz',
          label: 'Daily Quiz',
          Icon: Zap,
          show: flags.daily_quiz_enabled !== false,
        },
        {
          href: '/pyq',
          label: 'PYQ Library',
          Icon: FileText,
          show: flags.pyq_library_enabled !== false,
        },
      ].filter((item) => item.show)
    : [];

  const revisionItems = isLoggedIn
    ? [
        { href: '/bookmarks', label: 'Bookmarks', Icon: Bookmark, show: true },
        { href: '/mistakes', label: 'Mistake Notebook', Icon: BookX, show: true },
        {
          href: '/memory-rescue',
          label: 'Memory Rescue',
          Icon: Brain,
          badge: memoryRescueDueCount > 0 ? `${memoryRescueDueCount} due` : null,
          show: true,
        },
        { href: '/battle', label: 'Battle Room', Icon: Swords, show: true },
      ].filter((item) => item.show)
    : [];

  const groups = [
    { title: 'EXPLORE', items: exploreItems, mobileOnly: true },
    { title: 'STUDY', items: studyItems, mobileOnly: false },
    { title: 'REVISION', items: revisionItems, mobileOnly: false },
  ].filter((g) => g.items.length > 0);

  function renderNavLink(item) {
    const Icon = item.Icon;
    const active =
      pathname === item.href ||
      (item.href !== '/dashboard' && pathname?.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={false}
        onClick={() => onClose?.()}
        className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-semibold transition lg:gap-2.5 lg:px-3 lg:py-2 lg:text-sm ${
          active
            ? 'bg-[#0E1324] text-white shadow-sm'
            : 'text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 ${
            active ? 'text-[#FF6B00]' : 'text-slate-500'
          }`}
        />
        <span className="flex-1 truncate">{item.label}</span>
        {item.tag && (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              active
                ? 'bg-white/15 text-white'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {item.tag}
          </span>
        )}
        {item.badge && (
          <span
            className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${
              active
                ? 'bg-[#FF6B00] text-white'
                : 'bg-orange-100 text-[#FF6B00]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={() => onClose?.()}
        className={`fixed inset-0 bg-[#0E1324]/25 backdrop-blur-[3px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Right-to-Left Slide Panel (Shared Desktop & Mobile) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed right-0 top-0 flex h-full w-[60%] min-w-[215px] max-w-[256px] flex-col overflow-hidden rounded-l-2xl border-l border-[#E2E8F0] bg-white shadow-xl transition-transform duration-300 ease-out lg:w-[320px] lg:max-w-[320px] lg:rounded-l-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3.5">
          {isLoggedIn ? (
            <Link
              href="/profile"
              prefetch={false}
              onClick={() => onClose?.()}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 transition hover:bg-[#F8FAFC]"
            >
              <UserAvatar src={avatarUrl} name={userName} size={38} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0E1324]">
                  {userName || 'Aspirant'}
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {targetExam || 'View & edit profile'}
                </p>
              </div>
            </Link>
          ) : (
            <ReeMockLogo href="/" size="sm" />
          )}

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close menu"
            className="shrink-0 rounded-md border border-[#E2E8F0] p-1.5 text-[#0E1324] transition hover:bg-[#F8FAFC]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="space-y-4">
            {groups.map((group) => (
              <div
                key={group.title}
                className={`space-y-1 ${group.mobileOnly ? 'lg:hidden' : ''}`}
              >
                <p className="px-3 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.title}
                </p>
                {group.items.map(renderNavLink)}
              </div>
            ))}

            {isLoggedIn && isStaff && (
              <div className="space-y-1 border-t border-[#E2E8F0] pt-3">
                <Link
                  href="/admin"
                  prefetch={false}
                  onClick={() => onClose?.()}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-bold transition ${
                    pathname?.startsWith('/admin')
                      ? 'bg-[#0E1324] text-white'
                      : 'border border-orange-200 bg-orange-50 text-[#FF6B00] hover:bg-orange-100'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Admin Control Center</span>
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Footer: Skeleton while resolving auth, Hold-to-Log-Out when logged in, Sign In / Get Started when logged out */}
        {authLoading ? (
          <div
            aria-hidden="true"
            className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:p-4"
          >
            <div className="h-9 animate-pulse rounded-md bg-gray-200/80" />
            <div className="h-9 animate-pulse rounded-md bg-gray-200/80" />
          </div>
        ) : isLoggedIn ? (
          <div className="mt-auto shrink-0 border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <HoldToSignOutButton
              className="w-full"
              idleLabel="Log Out"
              holdingLabel="Hold to Log Out"
              signingOutLabel="Logging out..."
              hintText="Hold for 1.5s to log out"
              redirectTo="/"
              onSignedOut={() => onClose?.()}
            />
          </div>
        ) : (
          <div className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:p-4">
            <Link
              href="/login"
              prefetch={false}
              onClick={() => onClose?.()}
              className="inline-flex items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00]/60 lg:px-4 lg:py-2.5"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              prefetch={false}
              onClick={() => onClose?.()}
              className="inline-flex items-center justify-center gap-1 rounded-md bg-[#FF6B00] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00] lg:px-4 lg:py-2.5"
            >
              <span>Get Started</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
