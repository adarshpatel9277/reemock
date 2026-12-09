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
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminReportsList from '@/components/AdminReportsList';
import AdminTeamClient from '@/components/AdminTeamClient';
import AdminTestimonialsClient from '@/components/AdminTestimonialsClient';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const { user, role } = await getCachedUserProfile();
  const isAdmin = role === 'admin';

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  const [testsRes, reportsRes] = await Promise.all([
    db
      .from('mock_tests')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    db
      .from('question_reports')
      .select(
        'id, user_id, question_id, test_id, reason, status, created_at, questions(question_en, question_hi, section_name)'
      )
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  let totalStudents = 0;
  let activeEnrollments = 0;
  let totalRevenue = 0;
  let testimonials = [];
  let teamMembers = [];

  if (isAdmin) {
    const [
      studentsRes,
      enrollmentsRes,
      paymentsRes,
      testimonialsRes,
      teamProfilesRes,
    ] = await Promise.all([
      db
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student'),
      db
        .from('user_enrollments')
        .select('id', { count: 'exact', head: true })
        .gt('expires_at', nowIso),
      db.from('payments').select('amount_inr').eq('status', 'paid'),
      db
        .from('testimonials')
        .select(
          'id, student_name, exam_cleared, rank_or_score, message, is_featured, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(50),
      db
        .from('profiles')
        .select('id, full_name, role, created_at')
        .in('role', ['admin', 'teacher'])
        .order('role', { ascending: true }),
    ]);

    totalStudents = studentsRes.count ?? 0;
    activeEnrollments = enrollmentsRes.count ?? 0;
    totalRevenue = (paymentsRes.data ?? []).reduce(
      (sum, p) => sum + Number(p.amount_inr || 0),
      0
    );
    testimonials = testimonialsRes.data ?? [];

    const emailById = {};
    if (hasServiceRoleKey() && (teamProfilesRes.data ?? []).length > 0) {
      try {
        const { data: usersPage } = await db.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        (usersPage?.users ?? []).forEach((u) => {
          emailById[u.id] = u.email || '';
        });
      } catch {
        // Ignore auth admin list failure; team still renders names and roles
      }
    }

    teamMembers = (teamProfilesRes.data ?? []).map((p) => ({
      id: p.id,
      full_name: p.full_name || 'Team Member',
      role: p.role,
      email: emailById[p.id] || '',
    }));
  }

  const rawReports = reportsRes.data ?? [];
  const reporterIds = Array.from(
    new Set(rawReports.map((r) => r.user_id).filter(Boolean))
  );
  const nameByUserId = {};
  if (reporterIds.length > 0) {
    const { data: reporterProfiles } = await db
      .from('profiles')
      .select('id, full_name')
      .in('id', reporterIds);
    (reporterProfiles ?? []).forEach((p) => {
      nameByUserId[p.id] = p.full_name || 'Student';
    });
  }

  const openReports = rawReports.map((r) => ({
    id: r.id,
    reason: r.reason,
    studentName: nameByUserId[r.user_id] || 'Student',
    sectionName: r.questions?.section_name || '',
    questionText:
      r.questions?.question_en || r.questions?.question_hi || 'Question removed',
  }));

  const publishedTests = testsRes.count ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {isAdmin ? 'Admin Control Center' : 'Teacher Content Workspace'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {isAdmin
            ? 'Manage exams, bilingual mock tests, PYQ PDFs, team roles, and Razorpay-powered batches.'
            : 'Create mock tests, bulk-import Excel/CSV/JSON questions, upload PYQ PDFs, and resolve flagged questions.'}
        </p>
      </div>

      {isAdmin ? (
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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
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
              <BookOpen className="h-4 w-4 text-amber-400" />
              <span>Open Question Reports</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-amber-300">
              {openReports.length}
            </p>
          </div>
        </div>
      )}

      <div className={`grid gap-5 ${isAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        <Link
          href="/admin/tests"
          className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-indigo-500/60"
        >
          <BookOpen className="h-7 w-7 text-indigo-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Exams, Tests &amp; Questions
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Create categories, exams, mock tests, and bulk-upload Excel, CSV, or
            JSON bilingual questions.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 transition group-hover:translate-x-0.5">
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
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 transition group-hover:translate-x-0.5">
            Manage PYQs <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {isAdmin && (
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
              INR pricing, coupons &amp; validity.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 transition group-hover:translate-x-0.5">
              Manage Pricing <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        )}
      </div>

      <AdminReportsList initialReports={openReports} />

      {isAdmin && (
        <>
          <AdminTeamClient
            initialTeam={teamMembers}
            currentUserId={user?.id || ''}
          />
          <AdminTestimonialsClient initialTestimonials={testimonials} />
        </>
      )}
    </div>
  );
}
