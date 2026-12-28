import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminOverviewClient from '@/components/AdminOverviewClient';

export const dynamic = 'force-dynamic';

function resolveDateRange(search) {
  const rangeKey = String(search?.range || '30d');
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);

  if (rangeKey === 'today') {
    start.setHours(0, 0, 0, 0);
  } else if (rangeKey === '7d') {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (rangeKey === 'custom' && search?.from && search?.to) {
    const parsedFrom = new Date(`${search.from}T00:00:00`);
    const parsedTo = new Date(`${search.to}T23:59:59`);
    if (!Number.isNaN(parsedFrom.getTime()) && !Number.isNaN(parsedTo.getTime())) {
      start = parsedFrom;
      end = parsedTo;
    } else {
      start.setDate(start.getDate() - 29);
    }
  } else {
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  }

  return {
    rangeKey: ['today', '7d', '30d', 'custom'].includes(rangeKey)
      ? rangeKey
      : '30d',
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    startDate: start,
    endDate: end,
    customFrom: search?.from || start.toISOString().slice(0, 10),
    customTo: search?.to || end.toISOString().slice(0, 10),
  };
}

function buildDailySeries(rows, dateField, startDate, endDate) {
  const buckets = new Map();
  const cursor = new Date(startDate);
  cursor.setHours(0, 0, 0, 0);
  const stop = new Date(endDate);
  stop.setHours(23, 59, 59, 999);

  let guard = 0;
  while (cursor <= stop && guard < 90) {
    const key = cursor.toISOString().slice(0, 10);
    buckets.set(key, 0);
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  (rows ?? []).forEach((row) => {
    const raw = row?.[dateField];
    if (!raw) return;
    const key = new Date(raw).toISOString().slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, buckets.get(key) + 1);
    }
  });

  return Array.from(buckets.entries()).map(([key, value]) => ({
    label: key,
    shortLabel: key.slice(5),
    value,
  }));
}

export default async function AdminOverviewPage({ searchParams }) {
  const [resolvedSearch, { role }] = await Promise.all([
    searchParams,
    getCachedUserProfile(),
  ]);
  const isAdmin = isAdminOrOwner(role);
  const range = resolveDateRange(resolvedSearch);

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  const [
    testsRes,
    attemptsRangeRes,
    uniqueQCountRes,
    qMappingCountRes,
    reportsCountRes,
    reportsRes,
    questionGrowthRes,
  ] = await Promise.all([
    db
      .from('mock_tests')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    db
      .from('test_attempts')
      .select('id, status, started_at')
      .gte('started_at', range.startIso)
      .lte('started_at', range.endIso)
      .order('started_at', { ascending: false })
      .limit(1000),
    db.from('questions').select('id', { count: 'exact', head: true }),
    db.from('question_exam_map').select('id', { count: 'exact', head: true }),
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
    db
      .from('questions')
      .select('id, created_at')
      .gte('created_at', range.startIso)
      .lte('created_at', range.endIso)
      .order('created_at', { ascending: false })
      .limit(1000),
  ]);

  let totalStudents = 0;
  let rangeSignupsRows = [];
  let activeEnrollments = 0;
  let totalRevenue = 0;

  if (isAdmin) {
    const [studentsRes, signupsRangeRes, enrollmentsRes, paymentsRes] =
      await Promise.all([
        db
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'student'),
        db
          .from('profiles')
          .select('id, created_at')
          .gte('created_at', range.startIso)
          .lte('created_at', range.endIso)
          .order('created_at', { ascending: false })
          .limit(1000),
        db
          .from('user_enrollments')
          .select('id', { count: 'exact', head: true })
          .gt('expires_at', nowIso),
        db
          .from('payments')
          .select('amount_inr')
          .eq('status', 'paid')
          .order('created_at', { ascending: false })
          .limit(1000),
      ]);

    totalStudents = studentsRes.count ?? 0;
    rangeSignupsRows = signupsRangeRes.data ?? [];
    activeEnrollments = enrollmentsRes.count ?? 0;
    totalRevenue = (paymentsRes.data ?? []).reduce(
      (sum, p) => sum + Number(p.amount_inr || 0),
      0
    );
  }

  const attemptsData = attemptsRangeRes.data ?? [];
  const rangeAttempts = attemptsData.length;
  const rangeSubmitted = attemptsData.filter(
    (a) => a.status === 'submitted'
  ).length;
  const completionRate =
    rangeAttempts > 0 ? Math.round((rangeSubmitted / rangeAttempts) * 100) : 0;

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

  const questionGrowthRows = !questionGrowthRes?.error
    ? questionGrowthRes.data ?? []
    : [];

  const quickLinks = [
    {
      href: '/admin/questions',
      title: '100k Question Bank & Bulk Publish',
      desc: 'Paginated search, Select-All Bulk Publish, multi-exam mapping (#17) & validation checks.',
      iconName: 'Database',
      accent: 'text-[#FF6B00]',
    },
    {
      href: '/admin/questions/import',
      title: 'Guided Bulk Import Wizard',
      desc: 'Import CSV, XLSX, or JSON files with duplicate check, validation & multi-exam tagging.',
      iconName: 'Upload',
      accent: 'text-emerald-600',
    },
    {
      href: '/admin/mocks/builder',
      title: 'Smart Mock Test Builder',
      desc: 'Multi-step wizard with auto-pick from shared question bank, rules & CBT preview.',
      iconName: 'Sparkles',
      accent: 'text-blue-600',
    },
    {
      href: '/admin/mocks',
      title: 'Mock Tests Manager',
      desc: 'Edit test settings, negative marking, cutoff benchmarks & live schedule windows.',
      iconName: 'BookOpen',
      accent: 'text-[#0E1324]',
    },
    {
      href: '/admin/pyqs',
      title: 'Question-Based PYQs',
      desc: 'Tag and manage Year-Wise Previous Year Question CBT papers.',
      iconName: 'FileText',
      accent: 'text-blue-600',
    },
    {
      href: '/admin/current-affairs',
      title: 'Current Affairs Capsules',
      desc: 'Publish Daily, Weekly & Monthly digests with source URLs & related quizzes.',
      iconName: 'Newspaper',
      accent: 'text-[#FF6B00]',
    },
    ...(isAdmin
      ? [
          {
            href: '/admin/analytics',
            title: 'Content Analytics & CSV Export',
            desc: 'Most attempted exams, test accuracy, skipped question insights & CSV downloads.',
            iconName: 'BarChart3',
            accent: 'text-[#FF6B00]',
          },
          {
            href: '/admin/exams',
            title: 'Exams & Hierarchy',
            desc: 'Manage categories, exam stages, subjects, topics, pattern JSON & official URLs.',
            iconName: 'FolderTree',
            accent: 'text-blue-600',
          },
          {
            href: '/admin/users',
            title: 'Users, 5-Role RBAC & Access',
            desc: 'Assign Owner/Admin/Editor/Reviewer/Learner roles, suspend accounts & grant batches.',
            iconName: 'Users',
            accent: 'text-[#0E1324]',
          },
          {
            href: '/admin/batches',
            title: 'Batches & Pricing',
            desc: 'Manage exam batches, MRP savings, feature lists & All-Access Passes.',
            iconName: 'Crown',
            accent: 'text-amber-600',
          },
          {
            href: '/admin/coupons',
            title: 'Discount Coupons',
            desc: 'Configure percentage/flat promo codes, caps, usage limits & expiry.',
            iconName: 'Tag',
            accent: 'text-emerald-600',
          },
          {
            href: '/admin/audit-logs',
            title: 'Audit Logs',
            desc: 'Inspect staff actions across question edits, publishes, roles & suspensions.',
            iconName: 'History',
            accent: 'text-slate-700',
          },
          {
            href: '/admin/backup',
            title: 'Data Export & Backup',
            desc: 'Download Exams, Questions with mappings, Mocks & Materials as JSON or CSV.',
            iconName: 'Download',
            accent: 'text-emerald-600',
          },
          {
            href: '/admin/settings',
            title: 'Site Customizer',
            desc: 'Update branding, logo, colors, feature toggles & CBT rules live.',
            iconName: 'Sliders',
            accent: 'text-[#FF6B00]',
          },
        ]
      : []),
    {
      href: '/admin/reports',
      title: 'Question Reports Queue',
      desc: 'Review student-reported doubts and resolve or archive flagged issues.',
      iconName: 'Flag',
      accent: 'text-rose-600',
    },
  ];

  return (
    <AdminOverviewClient
      role={role}
      rangeKey={range.rangeKey}
      customFrom={range.customFrom}
      customTo={range.customTo}
      kpis={{
        uniqueQuestions: uniqueQCountRes.count ?? 0,
        totalExamMappings: qMappingCountRes.count ?? 0,
        publishedTests: testsRes.count ?? 0,
        rangeAttempts,
        rangeSubmitted,
        completionRate,
        openReportsCount: reportsCountRes.count ?? openReports.length,
        totalStudents,
        rangeSignups: rangeSignupsRows.length,
        activeEnrollments,
        totalRevenue,
      }}
      charts={{
        registrations: buildDailySeries(
          rangeSignupsRows,
          'created_at',
          range.startDate,
          range.endDate
        ),
        attempts: buildDailySeries(
          attemptsData,
          'started_at',
          range.startDate,
          range.endDate
        ),
        questionGrowth: buildDailySeries(
          questionGrowthRows,
          'created_at',
          range.startDate,
          range.endDate
        ),
      }}
      quickLinks={quickLinks}
      openReports={openReports}
    />
  );
}
