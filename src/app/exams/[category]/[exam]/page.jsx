import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerModeView from '@/components/ExplorerModeView';
import { createPublicClient } from '@/lib/supabase/public';
import { getExamPatternPills } from '@/lib/catalogData';
import {
  buildPyqCards,
  decodeSlug,
  getCompetitiveExplorerData,
  toSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function ExamDetailExplorerPage({ params, searchParams }) {
  const [{ category, exam }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const cleanCategory = decodeSlug(category);
  const cleanExam = decodeSlug(exam);

  const db = createPublicClient();
  const {
    categories,
    exams,
    subjects,
    mocks,
    pyqMocks,
    pyqMaterials,
    questionCountMap,
    slotsIndex,
  } = await getCompetitiveExplorerData(db);

  const catRow = categories.find(
    (c) => decodeSlug(c.slug) === cleanCategory || toSlug(c.name) === cleanCategory
  );
  const examRow = exams.find(
    (e) =>
      (decodeSlug(e.slug) === cleanExam || toSlug(e.name) === cleanExam) &&
      (!catRow || e.category_id === catRow.id)
  );
  if (!catRow || !examRow) {
    notFound();
  }

  const patternPills = getExamPatternPills(examRow);
  const examSubjects = subjects
    .filter((s) => s.exam_id === examRow.id)
    .map((s) => {
      const slug = s.slug || toSlug(s.name);
      const bucket = slotsIndex?.[examRow.id]?.[s.id] || {};
      const liveCount = Object.values(bucket).filter(
        (t) => Number(t?.questionCount || 0) > 0
      ).length;
      return {
        ...s,
        slug,
        badge: s.question_count ? `${s.question_count} Qs Section` : catRow.name,
        slotCountLabel: '50 Unlocked Practice Slots',
        liveCount,
      };
    });

  const examMocks = mocks
    .filter((m) => m.exam_id === examRow.id)
    .map((m) => ({
      ...m,
      questionCount: Number(m.questionCount ?? questionCountMap.get(m.id) ?? 0),
    }))
    .sort((a, b) => Number(b.questionCount || 0) - Number(a.questionCount || 0));

  const examPyqMocks = pyqMocks.filter((m) => m.exam_id === examRow.id);
  const examPyqMaterials = pyqMaterials.filter((m) => m.exam_id === examRow.id);
  const pyqCards = buildPyqCards({
    pyqMocks: examPyqMocks,
    pyqMaterials: examPyqMaterials,
    questionCountMap,
    fallbackSubjectLabel: examRow.name,
  });

  const initialTab = resolvedSearch?.tab ? String(resolvedSearch.tab) : 'mocks';
  const initialYear = resolvedSearch?.year ? String(resolvedSearch.year) : 'all';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name, href: `/exams/${catRow.slug}` },
            { label: examRow.name },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                {catRow.name} Examination
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                {examRow.name}
              </h1>
              {examRow.description && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {examRow.description}
                </p>
              )}
            </div>

            <Link
              href={`/exams/${catRow.slug}`}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              All {catRow.name} Exams
            </Link>
          </div>

          {patternPills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {patternPills.map((pill) => (
                <span
                  key={pill}
                  className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0E1324]"
                >
                  {pill}
                </span>
              ))}
            </div>
          )}
        </div>

        <ExplorerModeView
          initialTab={initialTab}
          initialYear={initialYear}
          mocks={examMocks}
          pyqCards={pyqCards}
          subjects={examSubjects}
          subjectHrefBase={`/exams/${catRow.slug}/${examRow.slug}`}
          practiceHref={`/practice?exam=${encodeURIComponent(examRow.id)}`}
          emptyMocksHint={`Explore ${examSubjects.length} subjects with 50 unlocked practice slots each or switch to Year-Wise PYQs.`}
        />
      </main>
      <Footer />
    </div>
  );
}
