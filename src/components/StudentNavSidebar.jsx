'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookX,
  Bookmark,
  Brain,
  Calculator,
  ClipboardList,
  Crown,
  FileText,
  Gift,
  Keyboard,
  LayoutDashboard,
  Newspaper,
  Radio,
  SlidersHorizontal,
  Swords,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import SignOutButton from '@/components/SignOutButton';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function StudentNavSidebar({
  userName = '',
  avatarUrl = '',
  targetExam = '',
  memoryRescueDueCount = 0,
}) {
  const pathname = usePathname();
  const settings = useSiteSettings();
  const flags = settings.feature_flags || {};

  const items = [
    { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard, show: true },
    { href: '/analytics', label: 'Analytics', Icon: BarChart3, show: true },
    { href: '/mocks', label: 'Mock Tests', Icon: ClipboardList, show: true },
    {
      href: '/practice',
      label: 'Custom Practice',
      Icon: SlidersHorizontal,
      show: true,
    },
    {
      href: '/current-affairs',
      label: 'Current Affairs',
      Icon: Newspaper,
      show: true,
    },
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
    { href: '/batches', label: 'Batches', Icon: Crown, show: true },
    {
      href: '/leaderboard',
      label: 'Leaderboard',
      Icon: Trophy,
      show: flags.leaderboard_enabled !== false,
    },
    { href: '/bookmarks', label: 'Bookmarks', Icon: Bookmark, show: true },
    { href: '/mistakes', label: 'Mistake Notebook', Icon: BookX, show: true },
    {
      href: '/memory-rescue',
      label: 'Memory Rescue',
      Icon: Brain,
      badge: memoryRescueDueCount > 0 ? `${memoryRescueDueCount} due` : null,
      show: true,
    },
    {
      href: '/typing-test',
      label: 'Typing Test',
      Icon: Keyboard,
      show: true,
    },
    {
      href: '/speed-maths',
      label: 'Speed Maths',
      Icon: Calculator,
      show: true,
    },
    {
      href: '/battle',
      label: 'Battle Room',
      Icon: Swords,
      show: true,
    },
    {
      href: '/refer',
      label: 'Refer & Earn',
      Icon: Gift,
      show: flags.referral_enabled !== false,
    },
    { href: '/profile', label: 'My Profile', Icon: User, show: true },
  ].filter((item) => item.show);

  return (
    <aside className="no-print sidebar-scroll w-full shrink-0 lg:sticky lg:top-[64px] lg:w-60 lg:self-start lg:max-h-[calc(100vh-72px)] lg:overflow-y-auto">
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        <Link
          href="/profile"
          prefetch={true}
          className="mb-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-2.5 transition hover:border-[#FF6B00]/40"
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

        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {items.map((item) => {
            const Icon = item.Icon;
            const active =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname?.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-orange-50 text-[#FF6B00]'
                    : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF6B00]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 hidden border-t border-slate-100 pt-3 lg:block">
          <SignOutButton className="w-full justify-center" />
        </div>
      </div>
    </aside>
  );
}
