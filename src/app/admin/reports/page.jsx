import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminReportsList from '@/components/AdminReportsList';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: rawReports } = await db
    .from('question_reports')
    .select(
      'id, user_id, question_id, test_id, reason, status, created_at, questions(question_en, question_hi, section_name)'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  const list = rawReports ?? [];
  const reporterIds = Array.from(
    new Set(list.map((r) => r.user_id).filter(Boolean))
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

  const formattedReports = list.map((r) => ({
    id: r.id,
    status: r.status || 'open',
    reason: r.reason,
    studentName: nameByUserId[r.user_id] || 'Student',
    sectionName: r.questions?.section_name || '',
    questionText:
      r.questions?.question_en || r.questions?.question_hi || 'Question removed',
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          Student Question Reports
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review flagged questions, resolve issues after fixing them in Mocks,
          or delete stale reports.
        </p>
      </div>
      <AdminReportsList initialReports={formattedReports} allowFilter />
    </div>
  );
}
