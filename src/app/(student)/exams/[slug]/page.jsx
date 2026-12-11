import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { buildQuestionExamLookup } from '@/lib/questionSharing';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: exam } = await supabase
    .from('exams')
    .select('name, description')
    .eq('slug', slug)
    .maybeSingle();

  if (!exam) {
    return { title: 'Exam Preparation | ReeMock' };
  }

  return {
    title: `${exam.name} Mock Tests, PYQs & Syllabus | ReeMock`,
    description:
      exam.description ||
      `Practice bilingual mock tests, sectional drills, syllabus, and verified PYQs for ${exam.name} on ReeMock.`,
    alternates: { canonical: `/exams/${slug}` },
  };
}

export default async function ExamDetailPage({ params }) {
  const [{ slug }, supabase, user] = await Promise.all([
    params,
    createClient(),
    getCachedUser(),
  ]);
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  const readDb = fallback ?? supabase;

  const [examRes, activeEnrollments] = await Promise.all([
    readDb
      .from('exams')
      .select('*, exam_categories(name)')
      .eq('slug', slug)
      .maybeSingle(),
    getActiveEnrollments(supabase, user?.id),
  ]);

  const exam = examRes.data;
  if (!exam) {
    notFound();
  }

  const [testsRes, pyqsRes, lookup] = await Promise.all([
    readDb
      .from('mock_tests')
      .select(
        'id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, batch_id'
      )
      .eq('exam_id', exam.id)
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
    readDb
      .from('pyq_materials')
      .select('*')
      .eq('exam_id', exam.id)
      .order('year', { ascending: false }),
    buildQuestionExamLookup(readDb),
  ]);

  const tests = testsRes.data ?? [];
  const pyqs = pyqsRes.data ?? [];
  const fullMocks = tests.filter(
    (t) => t.test_type === 'full_mock' || t.test_type === 'pyq_mock'
  );
  const sectionalTopicTests = tests.filter(
    (t) => t.test_type === 'sectional' || t.test_type === 'topic'
  );

  const sharedQuestionCount = lookup.questionIdsByExam.get(exam.id)?.size ?? 0;
  const stages = Array.isArray(exam.stages_json) ? exam.stages_json : [];
  const syllabus = Array.isArray(exam.syllabus_json) ? exam.syllabus_json : [];
  const patternSummary =
    typeof exam.pattern_json === 'string'
      ? exam.pattern_json
      : exam.pattern_json?.summary || '';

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

        {/* Exam Overview Banner (#2) */}
        <div className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {exam.exam_categories?.name && (
                  <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                    {exam.exam_categories.name}
                  </span>
                )}
                {stages.map((st) => (
                  <span
                    key={st}
                    className="rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-semibold text-[#0E1324]"
                  >
                    {st}
                  </span>
                ))}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                {exam.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                {exam.description ||
                  `Complete bilingual mock tests, chapter-wise practice from shared question banks, syllabus, and PYQ materials for ${exam.name}.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {exam.official_source_url && (
                <a
                  href={exam.official_source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Official Portal</span>
                </a>
              )}
              <Link
                href={`/practice?exam=${exam.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#EA580C]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Practice {exam.name} ({sharedQuestionCount} Qs)</span>
              </Link>
            </div>
          </div>

          {/* Exam Pattern Strip */}
          {patternSummary && (
            <div className="mt-5 rounded-xl border border-blue-200 bg-[#F3F8FF] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800">
                Exam Pattern &amp; Marking Scheme
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0E1324]">
                {patternSummary}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* #17 Shared Practice Question Pool Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-[#FFF7ED]/70 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00] text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Mapped Practice Question Pool ({sharedQuestionCount} Questions)
            </h2>
            <p className="text-xs text-slate-600">
              Generate instant bilingual 10, 20, or 30-question topic drills
              mapped specifically to {exam.name}.
            </p>
          </div>
        </div>
        <Link
          href={`/practice?exam=${exam.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1e293b]"
        >
          <span>Launch Practice Set →</span>
        </Link>
      </section>

      {/* Structured Syllabus (#2, #9) */}
      {syllabus.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0E1324]">
            <BookOpen className="h-5 w-5 text-[#FF6B00]" />
            <span>Structured {exam.name} Syllabus</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {syllabus.map((entry, idx) => (
              <div
                key={idx}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
              >
                <div>
                  {entry.stage && (
                    <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0E1324]">
                      {entry.stage}
                    </span>
                  )}
                  <h3 className="mt-2.5 text-base font-extrabold text-[#0E1324]">
                    {entry.subject || 'Subject'}
                  </h3>
                  {Array.isArray(entry.topics) && entry.topics.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {entry.topics.map((topic) => (
                        <Link
                          key={topic}
                          href={`/practice?exam=${exam.id}&chapter=${encodeURIComponent(
                            topic
                          )}`}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                        >
                          {topic}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Mocks */}
      <section>
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Full-Length &amp; PYQ Mock Tests ({fullMocks.length})
        </h2>
        {fullMocks.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fullMocks.map((test) => {
              const unlocked = hasContentAccess(activeEnrollments, {
                is_free: test.is_free,
                batch_id: test.batch_id,
              });

              return (
                <div
                  key={test.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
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
          <div className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center">
            <EmptyStateGraphic className="mx-auto h-24 w-36" />
            <p className="mt-2 text-xs font-semibold text-slate-500">
              No published full mock tests for this exam yet. Try Custom Practice above!
            </p>
          </div>
        )}
      </section>

      {/* Sectional & Topic Tests */}
      {sectionalTopicTests.length > 0 && (
        <section>
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Sectional &amp; Topic-Wise Tests ({sectionalTopicTests.length})
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sectionalTopicTests.map((test) => {
              const unlocked = hasContentAccess(activeEnrollments, {
                is_free: test.is_free,
                batch_id: test.batch_id,
              });
              return (
                <div
                  key={test.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
                >
                  <div>
                    <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0E1324]">
                      {test.test_type}
                    </span>
                    <h3 className="mt-2.5 font-bold text-[#0E1324]">
                      {test.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {test.duration_minutes} mins • +{test.positive_marks} / -
                      {test.negative_marks}
                    </p>
                  </div>
                  <Link
                    href={unlocked ? `/test/${test.id}` : '/batches'}
                    className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
                  >
                    {unlocked ? 'Start Drill →' : 'Unlock via Batch'}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PYQ Materials */}
      <section>
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          PYQ PDFs &amp; Study Notes ({pyqs.length})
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
                  className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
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
                      {[
                        item.year,
                        item.stage,
                        item.shift,
                        item.subject,
                        item.chapter_name,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    {unlocked ? (
                      <Link
                        href={`/pyq/view/${item.id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>View Protected PDF</span>
                      </Link>
                    ) : (
                      <Link
                        href="/batches"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#FF6B00] hover:bg-orange-100"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Unlock via Batch</span>
                      </Link>
                    )}

                    {item.chapter_name && (
                      <Link
                        href={`/practice?exam=${exam.id}&chapter=${encodeURIComponent(
                          item.chapter_name
                        )}`}
                        className="inline-flex w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-bold text-[#FF6B00] hover:border-[#FF6B00]"
                      >
                        Practice Questions from this Chapter →
                      </Link>
                    )}
                  </div>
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
