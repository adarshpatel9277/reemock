import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AdminSidebarShell from '@/components/AdminSidebarShell';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey, isStaffRole } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const { user, profile, role: normalizedRole, queryError } =
    await getCachedUserProfile();

  if (!user) {
    redirect('/login?next=/admin');
  }

  if (!isStaffRole(normalizedRole)) {
    const fixSql = `insert into public.profiles (id, role) values ('${user.id}', 'admin') on conflict (id) do update set role = 'admin';`;

    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0E1324]">
        <Navbar />
        <main className="mx-auto flex max-w-2xl px-4 py-14 sm:px-6">
          <div className="w-full rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3 text-[#FF6B00]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF3EB]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[#0E1324]">
                  Admin Access Required
                </h1>
                <p className="text-xs text-slate-600">
                  Your account does not currently have a staff role (
                  <code>owner</code>, <code>admin</code>, <code>editor</code>, or{' '}
                  <code>reviewer</code>) in <code>public.profiles</code>.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-500">Logged-in Email:</span>
                <span className="font-mono font-medium text-[#0E1324]">
                  {user.email || 'unknown'}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-500">User ID:</span>
                <span className="break-all font-mono text-blue-700">
                  {user.id}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-500">Detected Role:</span>
                <span className="font-mono font-semibold text-[#FF6B00]">
                  {profile?.role || 'none'}
                </span>
              </div>
              {queryError && (
                <div className="border-t border-slate-200 pt-2 text-xs text-rose-600">
                  <span className="font-semibold">Query Error: </span>
                  {queryError}
                </div>
              )}
            </div>

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Run this 1-line SQL in Supabase SQL Editor to grant admin role:
              </p>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-blue-100 bg-[#F3F8FF] p-3 font-mono text-xs text-[#0E1324]">
                {fixSql}
              </pre>
            </div>

            <div className="mt-6">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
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

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [reportsCountRes, pendingCountRes, pendingUpiCountRes] =
    await Promise.allSettled([
      db
        .from('question_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
      db
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending_review'),
      db
        .from('upi_payment_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
    ]);

  const openReportsCount =
    reportsCountRes.status === 'fulfilled' && !reportsCountRes.value?.error
      ? reportsCountRes.value.count ?? 0
      : 0;
  const pendingReviewCount =
    pendingCountRes.status === 'fulfilled' && !pendingCountRes.value?.error
      ? pendingCountRes.value.count ?? 0
      : 0;
  const pendingUpiCount =
    pendingUpiCountRes.status === 'fulfilled' && !pendingUpiCountRes.value?.error
      ? pendingUpiCountRes.value.count ?? 0
      : 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <AdminSidebarShell
        role={normalizedRole}
        fullName={profile?.full_name}
        avatarUrl={profile?.avatar_url}
        email={user.email}
        openReportsCount={openReportsCount}
        pendingReviewCount={pendingReviewCount}
        pendingUpiCount={pendingUpiCount}
      >
        {children}
      </AdminSidebarShell>
    </div>
  );
}
