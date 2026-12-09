import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Play,
} from 'lucide-react';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';

export const dynamic = 'force-dynamic';

export default async function ExamDetailPage({ params }) {
  const [{ slug }, supabase, user] = await Promise.all([
    params,
    createClient(),
    getCachedUser(),
  ]);
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;

  const [examRes, activeEnrollments] = await Promise.all([
    supabase
      .from('exams')
      .select('id, name, slug, description, exam_categories(name)')
      .eq('slug', slug)
      .maybeSingle(),
    getActiveEnrollments(supabase, user?.id),
  ]);

  let exam = examRes.data;
  if (examRes.error && fallback) {
    const retry = await fallback
      .from('exams')
      .select('id, name, slug, description, exam_categories(name)')
      .eq('slug', slug)
      .maybeSingle();
    exam = retry.data ?? null;
  }

  if (!exam) {
    notFound();
  }

  const [testsRes, pyqsRes] = await Promise.all([
    supabase
      .from('mock_tests')
      .select(
        'id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, batch_id'
      )
      .eq('exam_id', exam.id)
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('pyq_materials')
      .select('id, title, year, shift, subject, pdf_url, is_free, batch_id')
      .eq('exam_id', exam.id)
      .order('year', { ascending: false }),
  ]);

  let tests = testsRes.data ?? [];
  if (testsRes.error && fallback) {
    const retry = await fallback
      .from('mock_tests')
      .select(
        'id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, batch_id'
      )
      .eq('exam_id', exam.id)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    tests = retry.data ?? [];
  }

  let pyqs = pyqsRes.data ?? [];
  if (pyqsRes.error && fallback) {
    const retry = await fallback
      .from('pyq_materials')
      .select('id, title, year, shift, subject, pdf_url, is_free, batch_id')
      .eq('exam_id', exam.id)
      .order('year', { ascending: false });
    pyqs = retry.data ?? [];
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#FF6B00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>

        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {exam.exam_categories?.name && (
            <span className="rounded-md bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#FF6B00]">
              {exam.exam_categories.name}
            </span>
          )}
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {exam.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            {exam.description ||
              `Bilingual mock tests, sectional practice, and PYQ materials for ${exam.name}.`}
          </p>
        </div>
      </div>

      {/* Mock Tests */}
      <section>
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Mock Tests ({tests.length})
        </h2>
        {tests.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tests.map((test) => {
              const unlocked = hasContentAccess(activeEnrollments, {
                is_free: test.is_free,
                batch_id: test.batch_id,
              });

              return (
                <div
                  key={test.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          test.is_free
                            ? 'bg-emerald-50 text-emerald-700'
                            : unlocked
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-orange-50 text-[#FF6B00]'
                        }`}
                      >
                        {test.is_free
                          ? 'FREE'
                          : unlocked
                            ? 'UNLOCKED'
                            : 'PREMIUM'}
                      </span>
                      <span className="text-[11px] font-medium uppercase text-slate-400">
                        {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="mt-3 font-bold text-[#0E1324]">
                      {test.title}
                    </h3>
                    {(test.year || test.shift) && (
                      <p className="mt-1 text-xs text-slate-500">
                        {[test.year, test.shift].filter(Boolean).join(' • ')}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                        {test.duration_minutes} mins
                      </span>
                      <span>
                        +{test.positive_marks} / -{test.negative_marks}
                      </span>
                    </div>
                  </div>

                  {unlocked ? (
                    <Link
                      href={`/test/${test.id}`}
                      style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Test</span>
                    </Link>
                  ) : (
                    <Link
                      href="/batches"
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-[#FF6B00] hover:bg-orange-100"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Unlock Plan</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            No published mock tests for this exam yet.
          </p>
        )}
      </section>

      {/* PYQ Materials */}
      <section>
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          PYQ PDF Materials ({pyqs.length})
        </h2>
        {pyqs.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pyqs.map((item) => {
              const unlocked = hasContentAccess(activeEnrollments, {
                is_free: item.is_free,
                batch_id: item.batch_id,
              });

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <FileText className="h-5 w-5 text-[#FF6B00]" />
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          item.is_free
                            ? 'bg-emerald-50 text-emerald-700'
                            : unlocked
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-orange-50 text-[#FF6B00]'
                        }`}
                      >
                        {item.is_free
                          ? 'FREE'
                          : unlocked
                            ? 'UNLOCKED'
                            : 'PREMIUM'}
                      </span>
                    </div>
                    <h3 className="mt-3 font-bold text-[#0E1324]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {[item.year, item.shift, item.subject]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </div>

                  {unlocked ? (
                    <Link
                      href={`/pyq/view/${item.id}`}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#0E1324] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>View Protected PDF</span>
                    </Link>
                  ) : (
                    <Link
                      href="/batches"
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-[#FF6B00] hover:bg-orange-100"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Unlock via Batch</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            No PYQ PDF materials uploaded for this exam yet.
          </p>
        )}
      </section>
    </div>
  );
}
