'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardCheck, Home, Ticket, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const HIDDEN_PREFIXES = [
  '/test/',
  '/practice',
  '/battle',
  '/memory-rescue',
  '/admin',
  '/login',
  '/signup',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
];

const TABS = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    Icon: Home,
    match: (p) => p === '/dashboard' || p.startsWith('/dashboard/'),
  },
  {
    href: '/exams',
    label: 'Tests',
    Icon: ClipboardCheck,
    match: (p) =>
      p.startsWith('/exams') ||
      p.startsWith('/university') ||
      p.startsWith('/mocks'),
  },
  {
    href: '/batches',
    label: 'Batch Pass',
    Icon: Ticket,
    match: (p) => p.startsWith('/batches'),
  },
  {
    href: '/profile',
    label: 'Profile',
    Icon: User,
    match: (p) => p.startsWith('/profile'),
  },
];

function shouldShowBottomNav(pathname, isLoggedIn) {
  if (!isLoggedIn || !pathname) return false;
  return !HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

export default function MobileBottomNav({ isLoggedIn }) {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  const effectiveLoggedIn =
    typeof isLoggedIn === 'boolean' ? isLoggedIn : Boolean(user);

  if (!shouldShowBottomNav(pathname, effectiveLoggedIn)) {
    return null;
  }

  return (
    <>
      {/* Scroll spacer so fixed mobile bottom nav never hides footers or CTAs */}
      <div className="h-20 shrink-0 lg:hidden" aria-hidden="true" />
      <nav
        aria-label="Mobile bottom navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid h-16 grid-cols-4">
          {TABS.map((tab) => {
            const Icon = tab.Icon;
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                prefetch={false}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] transition ${
                  active
                    ? 'font-bold text-[#FF6B00]'
                    : 'font-medium text-[#64748B] hover:text-[#0E1324]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-[#FF6B00]"
                  />
                )}
                <Icon className="h-5 w-5" />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
