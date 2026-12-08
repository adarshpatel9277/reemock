import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Crown,
  FileUp,
  LayoutGrid,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in?next=/admin');
  }

  let profile = null;
  let queryError = null;

  const { data: userProfile, error: userProfileErr } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .maybeSingle();

  profile = userProfile ?? null;
  if (userProfileErr) {
    queryError = userProfileErr.message;
  }

  if ((!profile || !profile.role || userProfileErr) && hasServiceRoleKey()) {
    try {
      const admin = createAdminClient();
      const { data: adminProfile, error: adminErr } = await admin
        .from('profiles')
        .select('role, full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (adminProfile) {
        profile = adminProfile;
        queryError = null;
      } else if (adminErr) {
        queryError = queryError
          ? `${queryError} | Admin fallback: ${adminErr.message}`
          : adminErr.message;
      }
    } catch (err) {
      queryError = queryError
        ? `${queryError} | Admin fallback: ${err.message}`
        : err.message;
    }
  }

  const normalizedRole = profile?.role
    ? String(profile.role).trim().toLowerCase()
    : null;

  if (normalizedRole !== 'admin') {
    const fixSql = `insert into public.profiles (id, role) values ('${user.id}', 'admin') on conflict (id) do update set role = 'admin';`;

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <Navbar />
        <main className="mx-auto flex max-w-2xl px-4 py-14 sm:px-6">
          <div className="w-full rounded-2xl border border-amber-500/40 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
            <div className="flex items-center gap-3 text-amber-300">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  Admin Access Required
                </h1>
                <p className="text-xs text-slate-400">
                  Your account does not currently have `role = &apos;admin&apos;` in
                  `public.profiles`.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs sm:text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Logged-in Email:</span>
                <span className="font-mono text-white">
                  {user.email || 'unknown'}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">User ID:</span>
                <span className="break-all font-mono text-indigo-300">
                  {user.id}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Detected Role:</span>
                <span className="font-mono text-amber-300">
                  {profile?.role || 'none'}
                </span>
              </div>
              {queryError && (
                <div className="border-t border-slate-800 pt-2 text-xs text-rose-300">
                  <span className="font-semibold">Query Error: </span>
                  {queryError}
                </div>
              )}
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Run this 1-line SQL in Supabase SQL Editor to grant admin role:
              </p>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                {fixSql}
              </pre>
            </div>

            <div className="mt-6">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <div className="border-b border-slate-800 bg-slate-900/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-400">
            <ShieldCheck className="h-4 w-4" /> Admin
          </span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Overview</span>
          </Link>
          <Link
            href="/admin/tests"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Exams &amp; Tests</span>
          </Link>
          <Link
            href="/admin/pyq"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>PYQ PDFs</span>
          </Link>
          <Link
            href="/admin/batches"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Crown className="h-3.5 w-3.5" />
            <span>Batches &amp; Passes</span>
          </Link>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
