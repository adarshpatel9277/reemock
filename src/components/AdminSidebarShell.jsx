'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  ChevronRight,
  Crown,
  Database,
  Download,
  FileText,
  Flag,
  FolderTree,
  GraduationCap,
  History,
  IndianRupee,
  LayoutGrid,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Tag,
  Target,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import {
  getRoleDisplayLabel,
  isAdminOrOwner,
  normalizeRole,
} from '@/lib/rbac';

const SEGMENT_LABELS = {
  admin: 'Admin',
  mocks: 'Mock Tests',
  tests: 'Mock Tests',
  university: 'University Courses (NEP)',
  questions: 'Question Bank',
  import: 'Bulk Import & 50 Slots',
  pyqs: 'PYQ Papers',
  pyq: 'PYQ Papers',
  coverage: 'Syllabus Coverage',
  reports: 'Question Reports',
  analytics: 'Content Analytics',
  'audit-logs': 'Audit Logs',
  backup: 'Data Backup & Export',
  settings: 'Site Customizer',
  exams: 'Exams & Hierarchy',
  batches: 'Batches & Pricing',
  coupons: 'Discount Coupons',
  users: 'Users & Roles',
  testimonials: 'Testimonials',
  payments: 'UPI Payments',
};

export default function AdminSidebarShell({
  role,
  fullName,
  avatarUrl,
  email,
  openReportsCount = 0,
  pendingReviewCount = 0,
  pendingUpiCount = 0,
  children,
}) {
  const pathname = usePathname() || '/admin';
  const [mobileOpen, setMobileOpen] = useState(false);

  // Notification center dropdown (fetched once on mount + manual refresh, zero polling)
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifData, setNotifData] = useState(null);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState('');
  const notifRef = useRef(null);
  const mobileNotifRef = useRef(null);
  const notifMountedRef = useRef(false);

  // Global Admin Search (#6)
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const normRole = normalizeRole(role);
  const isAdmin = isAdminOrOwner(normRole);

  async function fetchNotifications() {
    setNotifLoading(true);
    setNotifError('');
    try {
      const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setNotifError(data?.error || 'Could not load alerts.');
        return;
      }
      setNotifData(data);
    } catch {
      setNotifError('Could not load alerts.');
    } finally {
      setNotifLoading(false);
    }
  }

  useEffect(() => {
    if (notifMountedRef.current) return;
    notifMountedRef.current = true;
    fetchNotifications();
  }, []);

  const liveOpenReports = notifData?.openReportsCount ?? Number(openReportsCount);
  const livePendingUpi = notifData?.pendingUpiCount ?? Number(pendingUpiCount);
  const notificationItems = Array.isArray(notifData?.items)
    ? notifData.items
    : [
        ...(isAdmin
          ? [
              {
                key: 'pending_payments',
                label: 'Pending UPI Approvals',
                count: Number(pendingUpiCount),
                href: '/admin/payments',
                tone: 'amber',
              },
            ]
          : []),
        {
          key: 'open_reports',
          label: 'Open Question Reports',
          count: Number(openReportsCount),
          href: '/admin/reports',
          tone: 'rose',
        },
        {
          key: 'pending_questions',
          label: 'Pending Review Questions',
          count: Number(pendingReviewCount),
          href: '/admin/questions?status=pending_review',
          tone: 'amber',
        },
      ];
  const totalNotifications =
    typeof notifData?.total === 'number'
      ? notifData.total
      : notificationItems.reduce((sum, item) => sum + Number(item.count || 0), 0);

  const coreLinks = [
    { href: '/admin', label: 'Overview', icon: LayoutGrid, exact: true },
    {
      href: '/admin/questions',
      matchPrefixes: ['/admin/questions'],
      exactExclude: '/admin/questions/import',
      label: 'Question Bank',
      icon: Database,
    },
    {
      href: '/admin/questions/import',
      label: 'Bulk Import & 50 Slots',
      icon: Upload,
    },
    {
      href: '/admin/coverage',
      label: 'Syllabus Coverage',
      icon: Target,
    },
    {
      href: '/admin/mocks',
      matchPrefixes: ['/admin/mocks', '/admin/tests'],
      label: 'Mock Tests',
      icon: BookOpen,
    },
    {
      href: '/admin/university',
      label: 'University Courses',
      icon: GraduationCap,
    },
    {
      href: '/admin/pyqs',
      matchPrefixes: ['/admin/pyqs', '/admin/pyq'],
      label: 'PYQ Papers (CBT)',
      icon: FileText,
    },
    {
      href: '/admin/reports',
      label: 'Question Reports',
      icon: Flag,
      badge: liveOpenReports > 0 ? liveOpenReports : null,
    },
  ];

  const governanceLinks = [
    {
      href: '/admin/analytics',
      label: 'Content Analytics',
      icon: BarChart3,
    },
    {
      href: '/admin/exams',
      label: 'Exams & Hierarchy',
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
      href: '/admin/audit-logs',
      label: 'Audit Logs',
      icon: History,
    },
    {
      href: '/admin/backup',
      label: 'Export & Backup',
      icon: Download,
    },
    {
      href: '/admin/settings',
      label: 'Site Customizer',
      icon: Sliders,
    },
    {
      href: '/admin/testimonials',
      label: 'Testimonials',
      icon: Award,
    },
    {
      href: '/admin/payments',
      label: 'UPI Payments',
      icon: IndianRupee,
      badge: livePendingUpi > 0 ? livePendingUpi : null,
      badgeClassName: 'bg-amber-100 text-amber-800',
    },
  ];

  // Breadcrumb segments derived cleanly from pathname
  const segments = pathname.split('/').filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => ({
    label: SEGMENT_LABELS[seg] || seg.replace(/-/g, ' '),
    href: '/' + segments.slice(0, idx + 1).join('/'),
    isLast: idx === segments.length - 1,
  }));

  useEffect(() => {
    function handleOutside(e) {
      const insideDesktopNotif =
        notifRef.current && notifRef.current.contains(e.target);
      const insideMobileNotif =
        mobileNotifRef.current && mobileNotifRef.current.contains(e.target);
      if (!insideDesktopNotif && !insideMobileNotif) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
          setSearchOpen(true);
        }
      } catch {
        // Ignore aborted searches
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchTerm]);

  function isLinkActive(item) {
    if (item.exactExclude && pathname.startsWith(item.exactExclude)) {
      return false;
    }
    if (item.exact) {
      return pathname === item.href;
    }
    if (Array.isArray(item.matchPrefixes)) {
      return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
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
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#FFF3EB] text-[#FF6B00]'
                  : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#FF6B00]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    item.badgeClassName || 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    );
  }

  const hasSearchHits =
    searchResults &&
    ((searchResults.exams?.length ?? 0) > 0 ||
      (searchResults.mocks?.length ?? 0) > 0 ||
      (searchResults.questions?.length ?? 0) > 0 ||
      (searchResults.students?.length ?? 0) > 0);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
      {/* Mobile Header Strip */}
      <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs lg:hidden">
        <div className="flex items-center gap-2.5">
          <UserAvatar src={avatarUrl} name={fullName || email} size={32} />
          <div>
            <p className="text-xs font-extrabold text-[#0E1324]">
              {fullName || 'Admin Studio'}
            </p>
            <p className="text-[11px] font-medium text-[#FF6B00]">
              {getRoleDisplayLabel(role)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div ref={mobileNotifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[#0E1324]"
              aria-label="Admin notifications"
            >
              <Bell className="h-4 w-4" />
              {totalNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-md bg-[#FF6B00] px-1 text-[9px] font-bold text-white">
                  {totalNotifications}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-lg border border-[#E2E8F0] bg-white p-3.5 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1324]">
                    Admin Alerts
                  </p>
                  <button
                    type="button"
                    disabled={notifLoading}
                    onClick={fetchNotifications}
                    aria-label="Refresh notifications"
                    className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${notifLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
                {notifError && (
                  <p className="mt-2 rounded bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700">
                    {notifError}
                  </p>
                )}
                <div className="mt-2.5 space-y-1.5">
                  {notificationItems.map((item) => (
                    <Link
                      key={item.key}
                      href={item.href}
                      prefetch={false}
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs hover:border-[#FF6B00]"
                    >
                      <span className="font-semibold text-[#0E1324]">{item.label}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                          item.count === 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.tone === 'amber'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {item.count}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Fixed Non-Collapsible Desktop Sidebar / Mobile Drawer (#6) */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } w-full shrink-0 lg:block lg:w-64`}
      >
        <div className="space-y-5 rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-xs lg:sticky lg:top-20">
          <div className="flex items-center gap-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <UserAvatar src={avatarUrl} name={fullName || email} size={38} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0E1324]">
                {fullName || 'Admin Staff'}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF6B00]">
                {isAdmin ? (
                  <ShieldCheck className="h-3 w-3" />
                ) : (
                  <UserCheck className="h-3 w-3" />
                )}
                <span>{getRoleDisplayLabel(role)}</span>
              </span>
            </div>
          </div>

          {renderNavGroup('Content & Operations', coreLinks)}
          {isAdmin && renderNavGroup('Governance & Platform', governanceLinks)}

          <div className="border-t border-slate-100 pt-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Exit to Student Portal</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area with Pro Topbar: Breadcrumbs + Global Search + Notification Center */}
      <main className="min-w-0 flex-1 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
          {/* Breadcrumbs */}
          <nav
            aria-label="Admin Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs"
          >
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.href} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                {crumb.isLast ? (
                  <span className="font-bold capitalize text-[#0E1324]">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="font-semibold capitalize text-slate-500 hover:text-[#FF6B00]"
                  >
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          {/* Search + Notification Bell */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div ref={searchRef} className="relative w-64 sm:w-72">
              <div className="flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 focus-within:border-[#FF6B00] focus-within:bg-white">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={() => {
                    if (searchResults) setSearchOpen(true);
                  }}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setSearchTerm(nextVal);
                    if (nextVal.trim().length < 2) {
                      setSearchResults(null);
                      setSearching(false);
                    }
                  }}
                  placeholder="Search exams, mocks, questions, users..."
                  className="w-full bg-transparent text-xs text-[#0E1324] placeholder-slate-400 focus:outline-none"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setSearchResults(null);
                      setSearchOpen(false);
                    }}
                    className="text-slate-400 hover:text-[#0E1324]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {searchOpen && searchTerm.trim().length >= 2 && (
                <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[90vw] rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-xl">
                  {searching ? (
                    <p className="p-2 text-xs text-slate-500">Searching...</p>
                  ) : !hasSearchHits ? (
                    <p className="p-2 text-xs text-slate-500">
                      No matching exams, mocks, questions, or students found.
                    </p>
                  ) : (
                    <div className="max-h-80 space-y-3 overflow-y-auto text-xs">
                      {searchResults.exams?.length > 0 && (
                        <div>
                          <p className="mb-1 px-2 text-[10px] font-bold uppercase text-slate-400">
                            Exams
                          </p>
                          {searchResults.exams.map((ex) => (
                            <Link
                              key={ex.id}
                              href="/admin/exams"
                              onClick={() => setSearchOpen(false)}
                              className="block rounded-lg px-2 py-1.5 font-semibold text-[#0E1324] hover:bg-[#FFF7ED] hover:text-[#FF6B00]"
                            >
                              {ex.name}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.mocks?.length > 0 && (
                        <div>
                          <p className="mb-1 px-2 text-[10px] font-bold uppercase text-slate-400">
                            Mock Tests
                          </p>
                          {searchResults.mocks.map((m) => (
                            <Link
                              key={m.id}
                              href="/admin/mocks"
                              onClick={() => setSearchOpen(false)}
                              className="block rounded-lg px-2 py-1.5 font-semibold text-[#0E1324] hover:bg-[#FFF7ED] hover:text-[#FF6B00]"
                            >
                              {m.title}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.questions?.length > 0 && (
                        <div>
                          <p className="mb-1 px-2 text-[10px] font-bold uppercase text-slate-400">
                            Question Bank
                          </p>
                          {searchResults.questions.map((q) => (
                            <Link
                              key={q.id}
                              href={`/admin/questions?q=${encodeURIComponent(
                                (q.question_en || '').slice(0, 30)
                              )}`}
                              onClick={() => setSearchOpen(false)}
                              className="block truncate rounded-lg px-2 py-1.5 font-medium text-[#0E1324] hover:bg-[#FFF7ED] hover:text-[#FF6B00]"
                            >
                              {q.question_en}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.students?.length > 0 && (
                        <div>
                          <p className="mb-1 px-2 text-[10px] font-bold uppercase text-slate-400">
                            Users
                          </p>
                          {searchResults.students.map((st) => (
                            <Link
                              key={st.id}
                              href="/admin/users"
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2 py-1.5 font-semibold text-[#0E1324] hover:bg-[#FFF7ED] hover:text-[#FF6B00]"
                            >
                              <span className="truncate">
                                {st.full_name || 'Student'}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {getRoleDisplayLabel(st.role)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell Dropdown (#6) */}
            <div ref={notifRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notification center"
                className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition hover:border-[#FF6B00]"
              >
                <Bell className="h-4 w-4" />
                {totalNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-md bg-[#FF6B00] px-1 text-[9px] font-bold text-white">
                    {totalNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1324]">
                      Admin Notification Center
                    </p>
                    <button
                      type="button"
                      disabled={notifLoading}
                      onClick={fetchNotifications}
                      aria-label="Refresh notifications"
                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[10px] font-bold text-slate-600 transition hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${notifLoading ? 'animate-spin' : ''}`}
                      />
                      <span>Refresh</span>
                    </button>
                  </div>
                  {notifError && (
                    <p className="mt-2 rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">
                      {notifError}
                    </p>
                  )}
                  <div className="mt-3 space-y-2">
                    {notificationItems.map((item) => (
                      <Link
                        key={item.key}
                        href={item.href}
                        prefetch={false}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs hover:border-[#FF6B00]"
                      >
                        <span className="font-semibold text-[#0E1324]">
                          {item.label}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                            item.count === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.tone === 'amber'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                  {notifData?.fetchedAt && (
                    <p className="mt-2.5 text-[10px] text-slate-400">
                      Updated {new Date(notifData.fetchedAt).toLocaleTimeString('en-IN')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
