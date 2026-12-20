'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookX,
  Bookmark,
  Brain,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Newspaper,
  Radio,
  SlidersHorizontal,
  Swords,
  Zap,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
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

  const studyItems = [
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
  ].filter((item) => item.show);

  const revisionItems = [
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
      href: '/battle',
      label: 'Battle Room',
      Icon: Swords,
      show: true,
    },
  ].filter((item) => item.show);

  const groups = [
    { title: 'STUDY', items: studyItems },
    { title: 'REVISION', items: revisionItems },
  ].filter((g) => g.items.length > 0);

  return (
    <aside className="no-print hidden w-full shrink-0 lg:sticky lg:top-[80px] lg:block lg:w-60 lg:self-start">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/80 bg-[#EEF2F6] p-2.5 shadow-sm lg:max-h-[calc(100vh-96px)]">
        <Link
          href="/profile"
          prefetch={true}
          className="mb-1.5 flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/90 p-2.5 transition hover:border-[#FF6B00]/50 hover:bg-white"
        >
          <UserAvatar src={avatarUrl} name={userName} size={36} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#0E1324]">
              {userName || 'Aspirant'}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {targetExam || 'View & edit profile'}
            </p>
          </div>
        </Link>

        <nav className="flex min-h-0 flex-1 gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:gap-0 lg:space-y-0.5 lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0">
          {groups.map((group) => (
            <div
              key={group.title}
              className="contents lg:flex lg:flex-col lg:space-y-0.5"
            >
              <p className="hidden px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.Icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/dashboard' &&
                    pathname?.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13.5px] font-semibold leading-snug transition ${
                      active
                        ? 'bg-[#0E1324] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white/80 hover:text-[#0E1324]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[#FF6B00]' : 'text-slate-500'
                      }`}
                    />
                    <span className="flex-1 whitespace-nowrap">{item.label}</span>
                    {item.badge && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
              })}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
