import Link from 'next/link';
import {
  BookOpen,
  Bookmark,
  ClipboardList,
  Crown,
  FileText,
  LayoutDashboard,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getUserRole } from '@/lib/supabase/admin';
import SignOutButton from '@/components/SignOutButton';

export default async function Navbar() {
  let user = null;
  let isAdmin = false;

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data?.user ?? null;

    if (user) {
      const role = await getUserRole(supabase, user.id);
      isAdmin = role === 'admin';
    }
  } catch {
    user = null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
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

        <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4 text-indigo-400" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <ClipboardList className="h-4 w-4 text-indigo-400" />
                <span>Mock Tests</span>
              </Link>
              <Link
                href="/pyq"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <FileText className="h-4 w-4 text-indigo-400" />
                <span>PYQ</span>
              </Link>
              <Link
                href="/batches"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <Crown className="h-4 w-4 text-amber-400" />
                <span>Batches</span>
              </Link>
              <Link
                href="/bookmarks"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <Bookmark className="h-4 w-4 text-indigo-400" />
                <span>Bookmarks</span>
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                >
                  <ShieldCheck className="h-4 w-4 text-indigo-400" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <ClipboardList className="h-4 w-4 text-indigo-400" />
                <span>Mock Tests</span>
              </Link>
              <Link
                href="/pyq"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
              >
                <BookOpen className="h-4 w-4 text-indigo-400" />
                <span>PYQs</span>
              </Link>
              <Link
                href="/batches"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
              >
                <Crown className="h-4 w-4 text-amber-400" />
                <span>Batches</span>
              </Link>
              <Link
                href="/sign-in"
                className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500"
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
