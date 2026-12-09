import Link from 'next/link';
import {
  BookOpen,
  BookX,
  Bookmark,
  ClipboardList,
  Crown,
  FileText,
  Gift,
  LayoutDashboard,
  Radio,
  ShieldCheck,
  Terminal,
  Trophy,
} from 'lucide-react';
import { getCachedUserProfile } from '@/lib/supabase/server';
import { isStaffRole } from '@/lib/supabase/admin';
import SignOutButton from '@/components/SignOutButton';

export default async function Navbar() {
  const { user, role } = await getCachedUserProfile();
  const isStaff = isStaffRole(role);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 transition group-hover:bg-indigo-500">
            <Terminal className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-white">
              Null Mock
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Zero Noise. Pure Practice.
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <LayoutDashboard className="h-4 w-4 text-indigo-400" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/live"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-slate-800 hover:text-emerald-200 sm:text-sm"
              >
                <Radio className="h-4 w-4 text-emerald-400" />
                <span>Live Tests</span>
              </Link>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <ClipboardList className="h-4 w-4 text-indigo-400" />
                <span>Mock Tests</span>
              </Link>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <Trophy className="h-4 w-4 text-amber-400" />
                <span>Leaderboard</span>
              </Link>
              <Link
                href="/pyq"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <FileText className="h-4 w-4 text-indigo-400" />
                <span>PYQ</span>
              </Link>
              <Link
                href="/batches"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <Crown className="h-4 w-4 text-amber-400" />
                <span>Batches</span>
              </Link>
              <Link
                href="/bookmarks"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <Bookmark className="h-4 w-4 text-indigo-400" />
                <span>Bookmarks</span>
              </Link>
              <Link
                href="/mistakes"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-slate-800 hover:text-rose-200 sm:text-sm"
              >
                <BookX className="h-4 w-4 text-rose-400" />
                <span>Mistakes</span>
              </Link>
              <Link
                href="/refer"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-slate-800 hover:text-emerald-200 sm:text-sm"
              >
                <Gift className="h-4 w-4 text-emerald-400" />
                <span>Refer &amp; Earn</span>
              </Link>
              {isStaff && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 sm:text-sm"
                >
                  <ShieldCheck className="h-4 w-4 text-indigo-400" />
                  <span>{role === 'admin' ? 'Admin Panel' : 'Teacher Panel'}</span>
                </Link>
              )}
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/live"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-slate-800 hover:text-emerald-200 sm:text-sm"
              >
                <Radio className="h-4 w-4 text-emerald-400" />
                <span>Live Tests</span>
              </Link>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <ClipboardList className="h-4 w-4 text-indigo-400" />
                <span>Mock Tests</span>
              </Link>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:text-sm"
              >
                <Trophy className="h-4 w-4 text-amber-400" />
                <span>Leaderboard</span>
              </Link>
              <Link
                href="/pyq"
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
              >
                <BookOpen className="h-4 w-4 text-indigo-400" />
                <span>PYQs</span>
              </Link>
              <Link
                href="/batches"
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
              >
                <Crown className="h-4 w-4 text-amber-400" />
                <span>Batches</span>
              </Link>
              <Link
                href="/sign-in"
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 sm:text-sm"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500 sm:text-sm"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
