import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Crown,
  FileUp,
  Flag,
  FolderTree,
  IndianRupee,
  Layers,
  Sliders,
  Tag,
  Users,
} from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminReportsList from '@/components/AdminReportsList';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const { role } = await getCachedUserProfile();
  const isAdmin = role === 'admin';

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  const [testsRes, attemptsRes, reportsCountRes, reportsRes] = await Promise.all([
    db
      .from('mock_tests')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    db.from('test_attempts').select('id', { count: 'exact', head: true }),
    db
      .from('question_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open'),
    db
      .from('question_reports')
      .select(
        'id, user_id, question_id, test_id, reason, status, created_at, questions(question_en, question_hi, section_name)'
      )
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  let totalStudents = 0;
  let activeEnrollments = 0;
  let totalRevenue = 0;

  if (isAdmin) {
    const [studentsRes, enrollmentsRes, paymentsRes] = await Promise.all([
      db
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student'),
      db
        .from('user_enrollments')
        .select('id', { count: 'exact', head: true })
        .gt('expires_at', nowIso),
      db.from('payments').select('amount_inr').eq('status', 'paid'),
    ]);

    totalStudents = studentsRes.count ?? 0;
    activeEnrollments = enrollmentsRes.count ?? 0;
    totalRevenue = (paymentsRes.data ?? []).reduce(
      (sum, p) => sum + Number(p.amount_inr || 0),
      0
    );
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
    status: r.status || 'open',
    reason: r.reason,
    studentName: nameByUserId[r.user_id] || 'Student',
    sectionName: r.questions?.section_name || '',
    questionText:
      r.questions?.question_en || r.questions?.question_hi || 'Question removed',
  }));

  const publishedTests = testsRes.count ?? 0;
  const totalAttempts = attemptsRes.count ?? 0;
  const openReportsCount = reportsCountRes.count ?? openReports.length;

  const quickLinks = [
    ...(isAdmin
      ? [
          {
            href: '/admin/settings',
            title: 'Site Customizer & Controls',
            desc: 'Logo, branding, hero copy, theme colors, feature flags & CBT rules.',
            icon: Sliders,
            accent: 'text-[#FF6B00]',
          },
          {
            href: '/admin/exams',
            title: 'Exams & Categories',
            desc: 'Create, edit, and delete exam categories and individual exams.',
            icon: FolderTree,
            accent: 'text-blue-600',
          },
        ]
      : []),
    {
      href: '/admin/mocks',
      title: 'Mock Tests & Questions',
      desc: 'Create, edit, delete tests & questions, or import Excel/CSV/JSON.',
      icon: BookOpen,
      accent: 'text-[#FF6B00]',
    },
    {
      href: '/admin/pyqs',
      title: 'PYQs & Study Materials',
      desc: 'Upload, edit, and manage PYQ PDFs, formula sheets & revision notes.',
      icon: FileUp,
      accent: 'text-blue-600',
    },
    ...(isAdmin
      ? [
          {
            href: '/admin/batches',
            title: 'Batches & Pricing',
            desc: 'Manage Paid Batches and All-Access Passes with INR pricing.',
            icon: Crown,
            accent: 'text-amber-600',
          },
          {
            href: '/admin/coupons',
            title: 'Discount Coupons',
            desc: 'Create, toggle, edit, and remove promo codes and expiry limits.',
            icon: Tag,
            accent: 'text-emerald-600',
          },
          {
            href: '/admin/users',
            title: 'Users, Roles & Enrollments',
            desc: 'Manage student/teacher/admin roles, enrollments & free trials.',
            icon: Users,
            accent: 'text-[#0E1324]',
          },
          {
            href: '/admin/testimonials',
            title: 'Testimonials & Toppers Wall',
            desc: 'Approve, feature, add, or remove aspirant success stories.',
            icon: Award,
            accent: 'text-amber-600',
          },
          {
            href: '/admin/payments',
            title: 'Payment History',
            desc: 'Inspect real Razorpay transactions and view GST receipts.',
            icon: IndianRupee,
            accent: 'text-emerald-600',
          },
        ]
      : []),
    {
      href: '/admin/reports',
      title: 'All Question Reports',
      desc: 'Review student-reported doubts, resolve issues, or clean resolved rows.',
      icon: Flag,
      accent: 'text-rose-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          {isAdmin ? 'Admin Control Center' : 'Teacher Content Workspace'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isAdmin
            ? 'Full live control over branding, feature switches, CBT rules, exams, mock tests, users, and revenue.'
            : 'Manage mock tests, bilingual Excel/CSV/JSON questions, PYQ PDFs, and student-flagged question reports.'}
        </p>
      </div>

      {/* Live KPIs */}
      {isAdmin ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="h-4 w-4 text-[#FF6B00]" />
              <span>Total Students</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              {totalStudents}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Activity className="h-4 w-4 text-blue-600" />
              <span>Total Attempts</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              {totalAttempts}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {publishedTests} published tests
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Crown className="h-4 w-4 text-amber-600" />
              <span>Active Enrollments</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              {activeEnrollments}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <IndianRupee className="h-4 w-4 text-emerald-600" />
              <span>Paid Revenue</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Flag className="h-4 w-4 text-rose-600" />
              <span>Open Reports</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">
              {openReportsCount}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Layers className="h-4 w-4 text-blue-600" />
              <span>Published Tests</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              {publishedTests}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Activity className="h-4 w-4 text-[#FF6B00]" />
              <span>Total Attempts</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              {totalAttempts}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Flag className="h-4 w-4 text-rose-600" />
              <span>Open Reports</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">
              {openReportsCount}
            </p>
          </div>
        </div>
      )}

      {/* Quick Navigation Modules */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Management Modules
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#FF6B00]"
              >
                <Icon className={`h-6 w-6 ${card.accent}`} />
                <h3 className="mt-3 text-base font-bold text-[#0E1324]">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {card.desc}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] transition group-hover:translate-x-0.5">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Open Reports Queue */}
      <AdminReportsList initialReports={openReports} />
    </div>
  );
}
