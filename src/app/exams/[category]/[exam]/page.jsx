import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerModeView from '@/components/ExplorerModeView';
import { getCategoryPassKey } from '@/lib/pass-access';
import { getExamPatternPills } from '@/lib/catalogData';
import {
  buildPyqCards,
  canonicalSlug,
  getCompetitiveCatalogMeta,
  getExamExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { category, exam } = await params;
  const { categories, exams } = await getCompetitiveCatalogMeta();
  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  const examRow = exams.find(
    (e) =>
      matchesSlug(e, exam, [e.name]) && (!catRow || e.category_id === catRow.id)
  );
  if (!catRow || !examRow) {
    return { title: 'Exam Not Found | ReeMock' };
  }
  return {
    title: `${examRow.name} Mock Tests & PYQs | ReeMock`,
    description:
      examRow.description ||
      `Practice ${examRow.name} full-length mocks, year-wise PYQ papers, and subject-wise practice mocks.`,
  };
}

export default async function ExamDetailExplorerPage({ params, searchParams }) {
  const [{ category, exam }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const { categories, exams, subjects } = await getCompetitiveCatalogMeta();

  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  const examRow = exams.find(
    (e) =>
      matchesSlug(e, exam, [e.name]) && (!catRow || e.category_id === catRow.id)
  );
  if (!catRow || !examRow) {
    notFound();
  }

  const rawExamSubjects = subjects.filter((s) => s.exam_id === examRow.id);
  const { mocks, pyqMocks, questionCountMap, slotsIndex } =
    await getExamExplorerData(examRow.id, rawExamSubjects);

  const catSlug = canonicalSlug(catRow.slug, catRow.name);
  const examSlug = canonicalSlug(examRow.slug, examRow.name);
  const patternPills = getExamPatternPills(examRow);
  const examSubjects = rawExamSubjects
    .map((s) => {
      const slug = canonicalSlug(s.slug, s.name);
      const bucket = slotsIndex?.[examRow.id]?.[s.id] || {};
      const liveCount = Object.values(bucket).filter(
        (t) => Number(t?.questionCount || 0) > 0
      ).length;
      return {
        ...s,
        slug,
        badge: s.question_count ? `${s.question_count} Qs Section` : catRow.name,
        slotCountLabel: 'Subject-Wise Practice Mocks',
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
  const pyqCards = buildPyqCards({
    pyqMocks: examPyqMocks,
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
            { label: catRow.name, href: `/exams/${catSlug}` },
            { label: examRow.name },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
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
              href={`/exams/${catSlug}`}
              className="rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              All {catRow.name} Exams
            </Link>
          </div>

          {patternPills.length > 0 && (
            <div className="mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:gap-2">
              {patternPills.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex h-7 shrink-0 items-center justify-center whitespace-nowrap rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[11px] font-medium text-[#0E1324] sm:h-8 sm:px-3 sm:text-xs"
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
          subjectHrefBase={`/exams/${catSlug}/${examSlug}`}
          practiceHref={`/practice?exam=${encodeURIComponent(examRow.id)}`}
          requiredPassKey={getCategoryPassKey(catSlug)}
          targetTitle={`${catRow.name} — ${examRow.name}`}
          emptyMocksHint={`Explore ${examSubjects.length} subjects for topic-wise practice tests or switch to Year-Wise PYQs.`}
        />
      </main>
      <Footer />
    </div>
  );
}
