'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Crown,
  FileUp,
  Flag,
  FolderTree,
  IndianRupee,
  LayoutGrid,
  Menu,
  Newspaper,
  ShieldCheck,
  Sliders,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';

export default function AdminSidebarShell({
  role,
  fullName,
  avatarUrl,
  email,
  children,
}) {
  const pathname = usePathname() || '/admin';
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = role === 'admin';

  const coreLinks = [
    { href: '/admin', label: 'Overview', icon: LayoutGrid, exact: true },
    {
      href: '/admin/mocks',
      matchPrefixes: ['/admin/mocks', '/admin/tests'],
      label: 'Mock Tests & Questions',
      icon: BookOpen,
    },
    {
      href: '/admin/pyqs',
      matchPrefixes: ['/admin/pyqs', '/admin/pyq'],
      label: 'PYQs & Study Notes',
      icon: FileUp,
    },
    {
      href: '/admin/current-affairs',
      label: 'Current Affairs',
      icon: Newspaper,
    },
    {
      href: '/admin/reports',
      label: 'Question Reports',
      icon: Flag,
    },
  ];

  const adminOnlyLinks = [
    {
      href: '/admin/settings',
      label: 'Site Customizer',
      icon: Sliders,
    },
    {
      href: '/admin/exams',
      label: 'Exams & Categories',
      icon: FolderTree,
    },
    {
      href: '/admin/batches',
      label: 'Batches & Pricing',
      icon: Crown,
    },
    {
      href: '/admin/coupons',
      label: 'Discount Coupons',
      icon: Tag,
    },
    {
      href: '/admin/users',
      label: 'Users & Roles',
      icon: Users,
    },
    {
      href: '/admin/testimonials',
      label: 'Testimonials',
      icon: Award,
    },
    {
      href: '/admin/payments',
      label: 'Payment History',
      icon: IndianRupee,
    },
  ];

  function isLinkActive(item) {
    if (item.exact) {
      return pathname === item.href;
    }
    if (Array.isArray(item.matchPrefixes)) {
      return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
    }
    return pathname.startsWith(item.href);
  }

  function renderNavGroup(title, items) {
    return (
      <div className="space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {title}
        </p>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isLinkActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border border-orange-200 bg-[#FFF3EB] text-[#FF6B00]'
                  : 'border border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0E1324]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-[#FF6B00]' : 'text-slate-400'
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <UserAvatar
            src={avatarUrl || ''}
            name={fullName || 'Admin'}
            size={36}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#0E1324]">
              {fullName || 'Team Member'}
            </p>
            <p className="truncate text-[11px] text-slate-500">{email}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-[#FFF3EB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FF6B00]">
              {isAdmin ? (
                <ShieldCheck className="h-3 w-3" />
              ) : (
                <UserCheck className="h-3 w-3" />
              )}
              {isAdmin ? 'Super Admin' : 'Teacher'}
            </span>
          </div>
        </div>

        {renderNavGroup('Content Workspace', coreLinks)}
        {isAdmin && renderNavGroup('Platform Control', adminOnlyLinks)}
      </div>

      <div className="space-y-1 border-t border-slate-200 pt-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#0E1324]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
          <span>Student Dashboard</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      {/* Mobile Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
          <ShieldCheck className="h-4 w-4" />
          <span>{isAdmin ? 'Admin Control Center' : 'Teacher Workspace'}</span>
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324]"
        >
          {mobileOpen ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Menu</span>
            </>
          ) : (
            <>
              <Menu className="h-4 w-4" />
              <span>Admin Menu</span>
            </>
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white lg:hidden">
          {sidebarContent}
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
