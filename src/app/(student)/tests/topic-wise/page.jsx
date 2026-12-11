import Link from 'next/link';
import { BookOpen, Clock, Play } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { buildQuestionExamLookup, fetchAllPaginated } from '@/lib/questionSharing';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function TopicWiseTestsPage({ searchParams }) {
  const resolvedSearch = await searchParams;
  const selectedExamFilter = resolvedSearch?.exam || 'all';

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, topicTestsRes, questionsRes, lookup] = await Promise.all([
    db
      .from('exams')
      .select('id, name')
      .eq('is_active', true)
      .order('name', { ascending: true }),
    db
      .from('mock_tests')
      .select('id, title, topic_name, subject_name, duration_minutes, positive_marks, negative_marks, exams(name)')
      .eq('is_published', true)
      .eq('test_type', 'topic')
      .order('created_at', { ascending: false }),
    fetchAllPaginated((from, to) =>
      db.from('questions').select('id, section_name, chapter_name').range(from, to)
    ),
    buildQuestionExamLookup(db),
  ]);

  const exams = examsRes.data ?? [];
  const topicTests = topicTestsRes.data ?? [];

  const topicMap = new Map();
  (questionsRes.data ?? []).forEach((q) => {
    const ch = q.chapter_name;
    if (!ch) return;
    if (selectedExamFilter !== 'all') {
      const mapped = lookup.examIdsByQuestion.get(q.id);
      if (!mapped || !mapped.has(selectedExamFilter)) return;
    }
    const key = `${q.section_name || 'General'}::${ch}`;
    if (!topicMap.has(key)) {
      topicMap.set(key, {
        subject: q.section_name || 'General',
        topic: ch,
        count: 0,
      });
    }
    topicMap.get(key).count += 1;
  });

  const topicCards = Array.from(topicMap.values()).sort(
    (a, b) => b.count - a.count
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
            <BookOpen className="h-3.5 w-3.5" />
            Shared Multi-Exam Chapter Bank (#17 + #20)
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Topic-Wise &amp; Chapter Practice
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Master one high-weightage chapter at a time using shared exam-mapped
            questions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/mocks"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            All Mocks
          </Link>
          <Link
            href="/tests/sectional"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            Sectional Tests →
          </Link>
        </div>
      </div>

      {/* Exam Filter Pills (#17) */}
      {exams.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <Link
            href="/tests/topic-wise"
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold ${
              selectedExamFilter === 'all'
                ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-[#FF6B00]'
            }`}
          >
            All Exams
          </Link>
          {exams.map((ex) => (
            <Link
              key={ex.id}
              href={`/tests/topic-wise?exam=${ex.id}`}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold ${
                selectedExamFilter === ex.id
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-[#FF6B00]'
              }`}
            >
              {ex.name}
            </Link>
          ))}
        </div>
      )}

      {/* Chapters Grid */}
      {topicCards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topicCards.map((item) => (
            <div
              key={`${item.subject}-${item.topic}`}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
            >
              <div>
                <span className="rounded-full bg-[#F3F8FF] px-3 py-0.5 text-[11px] font-bold text-[#0E1324]">
                  {item.subject}
                </span>
                <h2 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                  {item.topic}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {item.count} shared question(s) in bank
                </p>
              </div>
              <Link
                href={`/practice?${
                  selectedExamFilter !== 'all'
                    ? `exam=${selectedExamFilter}&`
                    : ''
                }chapter=${encodeURIComponent(item.topic)}&count=10`}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Practice Chapter</span>
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
          <EmptyStateGraphic className="mx-auto h-28 w-40" />
          <p className="mt-3 text-sm font-bold text-[#0E1324]">
            No Tagged Topics Found for This Filter
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Select All Exams or explore the Custom Practice Builder.
          </p>
          <Link
            href="/practice"
            className="mt-4 inline-flex rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white"
          >
            Open Custom Builder
          </Link>
        </div>
      )}

      {/* Published Formal Topic Tests */}
      {topicTests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Published Topic-Wise Mocks ({topicTests.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topicTests.map((t) => (
              <div
                key={t.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
              >
                <div>
                  <h3 className="text-base font-bold text-[#0E1324]">
                    {t.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {[t.exams?.name, t.subject_name, t.topic_name]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                    {t.duration_minutes} mins
                  </p>
                </div>
                <Link
                  href={`/test/${t.id}`}
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
                >
                  Start Topic Test →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
