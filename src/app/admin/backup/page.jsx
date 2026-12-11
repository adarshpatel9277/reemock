import { redirect } from 'next/navigation';
import {
  BookOpen,
  Database,
  Download,
  FileText,
  FolderTree,
} from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminBackupPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/backup');
  if (!isAdminOrOwner(role)) redirect('/admin');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [exRes, qRes, tRes, mRes] = await Promise.all([
    db.from('exams').select('id', { count: 'exact', head: true }),
    db.from('questions').select('id', { count: 'exact', head: true }),
    db.from('mock_tests').select('id', { count: 'exact', head: true }),
    db.from('pyq_materials').select('id', { count: 'exact', head: true }),
  ]);

  const cards = [
    {
      dataset: 'exams',
      title: 'Exams & Categories',
      count: exRes.count ?? 0,
      desc: 'All categories, exams, slugs, pattern rules, and official URLs.',
      Icon: FolderTree,
      supportsCsv: true,
    },
    {
      dataset: 'questions',
      title: 'Question Bank & Exam Mappings',
      count: qRes.count ?? 0,
      desc: 'Every unique bilingual question along with its multi-exam mapping IDs (#17).',
      Icon: Database,
      supportsCsv: true,
    },
    {
      dataset: 'tests',
      title: 'Mock Tests Configuration',
      count: tRes.count ?? 0,
      desc: 'Published & draft test settings, marking schemes, cutoffs & schedules.',
      Icon: BookOpen,
      supportsCsv: true,
    },
    {
      dataset: 'materials',
      title: 'PYQs & Study Materials',
      count: mRes.count ?? 0,
      desc: 'Uploaded PYQ PDFs, formula sheets, revision notes & metadata.',
      Icon: FileText,
      supportsCsv: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <Download className="h-6 w-6 text-[#FF6B00]" />
            <span>Data Export &amp; Platform Backup</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Download full snapshots of Exams, Questions with multi-exam
            mappings, Tests, and Study Materials in JSON or CSV format.
          </p>
        </div>

        <a
          href="/api/admin/backup?dataset=all&format=json"
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
        >
          <Download className="h-4 w-4" />
          <span>Download Complete JSON Backup</span>
        </a>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.Icon;
          return (
            <div
              key={card.dataset}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF6B00]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-extrabold text-[#0E1324]">
                    {card.count} Records
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#0E1324]">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {card.desc}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <a
                  href={`/api/admin/backup?dataset=${card.dataset}&format=json`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e293b]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </a>
                {card.supportsCsv && (
                  <a
                    href={`/api/admin/backup?dataset=${card.dataset}&format=csv`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
