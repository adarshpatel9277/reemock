import Link from 'next/link';
import { BookOpen, Clock, Play } from 'lucide-react';
import {
  getCachedBankSummary,
  getCachedMockTestsByFilter,
  getExams,
} from '@/lib/cachedData';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const revalidate = 3600;

export default async function TopicWiseTestsPage({ searchParams }) {
  const resolvedSearch = await searchParams;
  const selectedExamFilter = resolvedSearch?.exam || 'all';

  const [exams, topicTests, bankSummary] = await Promise.all([
    getExams(),
    getCachedMockTestsByFilter({
      testType: 'topic',
      includeExamMeta: true,
      limit: 120,
    }),
    getCachedBankSummary(),
  ]);

  const topicCards = (bankSummary.topicCounts ?? [])
    .map((entry) => ({
      subject: entry.subject,
      topic: entry.topic,
      count:
        selectedExamFilter === 'all'
          ? entry.count
          : Number(entry.examCounts?.[selectedExamFilter] || 0),
    }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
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
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            All Mocks
          </Link>
          <Link
            href="/tests/sectional"
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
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
              prefetch={false}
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
              className="flex h-full flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs"
            >
              <div>
                <span className="rounded-md bg-[#F3F8FF] px-3 py-0.5 text-[11px] font-bold text-[#0E1324]">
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
                prefetch={false}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Practice Chapter</span>
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
          <EmptyStateGraphic className="mx-auto h-28 w-40" />
          <p className="mt-3 text-sm font-bold text-[#0E1324]">
            No Tagged Topics Found for This Filter
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Select All Exams to browse available topic-wise tests.
          </p>
          <Link
            href="/exams"
            className="mt-4 inline-flex rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white"
          >
            Browse All Exams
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
                className="flex h-full flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs"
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
                  prefetch={false}
                  className="mt-4 inline-flex items-center justify-center rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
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
