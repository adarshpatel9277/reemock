import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Crown,
  FileUp,
  IndianRupee,
  Layers,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  const [studentsRes, testsRes, enrollmentsRes, paymentsRes] =
    await Promise.all([
      db
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student'),
      db
        .from('mock_tests')
        .select('*', { count: 'exact', head: true })
        .eq('is_published', true),
      db
        .from('user_enrollments')
        .select('*', { count: 'exact', head: true })
        .gt('expires_at', nowIso),
      db
        .from('payments')
        .select('amount_inr')
        .eq('status', 'paid'),
    ]);

  const totalStudents = studentsRes.count ?? 0;
  const publishedTests = testsRes.count ?? 0;
  const activeEnrollments = enrollmentsRes.count ?? 0;
  const totalRevenue = (paymentsRes.data ?? []).reduce(
    (sum, p) => sum + Number(p.amount_inr || 0),
    0
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Admin Control Center
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage exams, bilingual mock tests, PYQ PDFs, and Razorpay-powered
          batches.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Users className="h-4 w-4 text-indigo-400" />
            <span>Total Students</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {totalStudents}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Layers className="h-4 w-4 text-cyan-400" />
            <span>Published Tests</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {publishedTests}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Crown className="h-4 w-4 text-amber-400" />
            <span>Active Enrollments</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {activeEnrollments}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <IndianRupee className="h-4 w-4 text-emerald-400" />
            <span>Total Paid Revenue</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-300">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Link
          href="/admin/tests"
          className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-indigo-500/60"
        >
          <BookOpen className="h-7 w-7 text-indigo-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Exams, Tests &amp; Questions
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Create categories, exams, mock tests, and add or bulk-upload
            bilingual JSON questions.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:translate-x-0.5 transition">
            Open Manager <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/admin/pyq"
          className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-indigo-500/60"
        >
          <FileUp className="h-7 w-7 text-cyan-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            PYQ PDF Library Uploader
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Upload PDFs directly to Supabase Storage bucket `pyq-pdfs` and
            attach exam/year/shift metadata.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:translate-x-0.5 transition">
            Manage PYQs <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/admin/batches"
          className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-indigo-500/60"
        >
          <Crown className="h-7 w-7 text-amber-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Batches &amp; All-Access Passes
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Create, edit, and publish Paid Batches and All-Access Passes with
            INR pricing &amp; validity.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:translate-x-0.5 transition">
            Manage Pricing <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
