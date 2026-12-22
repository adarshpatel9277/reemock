import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, BookOpen } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import CategoryExamsGridClient from '@/components/CategoryExamsGridClient';
import {
  buildEnrichedCategories,
  findCatalogCategoryBySlug,
  getCanonicalCategoryRouteSlug,
} from '@/lib/examCatalogBridge';
import {
  canonicalSlug,
  getCachedCompetitiveExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { category } = await params;
  const catalogCat = findCatalogCategoryBySlug(category);
  if (catalogCat) {
    return {
      title: `${catalogCat.name} Exams`,
      description: `Browse ${catalogCat.examCount} verified 2026 ${catalogCat.name} exams, live mocks, PYQs, and bilingual syllabus guides.`,
    };
  }
  const { categories, exams } = await getCachedCompetitiveExplorerData();
  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  if (catRow) {
    return {
      title: `${catRow.name} Exams`,
      description: `Browse verified ${catRow.name} exams, subject-wise mocks, PYQs, and topic-wise practice tests.`,
    };
  }
  const legacyExam = exams.find((e) => matchesSlug(e, category, [e.name]));
  if (legacyExam) {
    return { title: `${legacyExam.name} Mock Tests` };
  }
  return { title: 'Category Not Found' };
}

export default async function ExamCategoryPage({ params }) {
  const { category } = await params;

  const { categories, exams, subjects, mocks, pyqMocks, questionCountMap } =
    await getCachedCompetitiveExplorerData();

  const enrichedCategories = buildEnrichedCategories({
    dbCategories: categories,
    dbExams: exams,
    dbMocks: mocks,
    dbPyqMocks: pyqMocks,
    dbSubjects: subjects,
    questionCountMap,
  });

  const catalogCat = findCatalogCategoryBySlug(category);
  if (catalogCat) {
    const canonicalRoute = getCanonicalCategoryRouteSlug(catalogCat);
    if (String(category || '').toLowerCase() !== canonicalRoute) {
      redirect(`/exams/${canonicalRoute}`);
    }

    const enriched = enrichedCategories.find((c) => c.id === catalogCat.id);
    if (enriched) {
      const hasLive = enriched.hasLiveQuestions;

      return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
          <Navbar />
          <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ExplorerBreadcrumb
                items={[
                  { label: 'Exams', href: '/exams' },
                  { label: enriched.name },
                ]}
              />
              <Link
                href="/exams"
                className="mb-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Categories</span>
              </Link>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold ${
                    hasLive
                      ? 'bg-[#FFF7ED] text-[#FF6B00]'
                      : 'bg-[#EEF2F6] text-[#0E1324]'
                  }`}
                >
                  {enriched.shortLabel}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {enriched.nameHi}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                {enriched.name}
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
                {enriched.examCount} exams with verified 2026 patterns, negative
                marking, qualifying cutoffs, and bilingual (EN + HI) mock lists.
              </p>
            </div>

            <CategoryExamsGridClient
              categoryName={enriched.name}
              shortLabel={enriched.shortLabel}
              searchPlaceholder={enriched.searchPlaceholder}
              exams={enriched.enrichedSubExams}
            />
          </main>
          <Footer />
        </div>
      );
    }
  }

  // Fallback for any DB-only category or legacy exam slug
  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  if (!catRow) {
    const legacyExam = exams.find((e) => matchesSlug(e, category, [e.name]));
    if (legacyExam) {
      const parentCat = categories.find((c) => c.id === legacyExam.category_id);
      if (parentCat) {
        redirect(
          `/exams/${canonicalSlug(parentCat.slug, parentCat.name)}/${canonicalSlug(legacyExam.slug, legacyExam.name)}`
        );
      }
    }
    notFound();
  }

  const catSlug = canonicalSlug(catRow.slug, catRow.name);
  const categoryExams = exams
    .filter((e) => e.category_id === catRow.id)
    .map((exam) => {
      const examSubjs = subjects.filter((s) => s.exam_id === exam.id);
      const liveMocks = mocks.filter(
        (m) => m.exam_id === exam.id && Number(m.questionCount || 0) > 0
      );
      const slugPath = canonicalSlug(exam.slug, exam.name);
      return {
        id: exam.id,
        name: exam.name,
        conductingBody: catRow.name,
        stages: exam.description || '',
        subjectCount: examSubjs.length,
        subjectNames: examSubjs.map((s) => s.name),
        liveMockCount: liveMocks.length,
        hasLiveQuestions: liveMocks.length > 0,
        href: `/exams/${catSlug}/${slugPath}`,
      };
    });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[{ label: 'Exams', href: '/exams' }, { label: catRow.name }]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            Exam Category
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {catRow.name} Examinations
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Select an exam below to explore subjects, full-length mocks, and
            topic-wise practice tests.
          </p>
        </div>

        {categoryExams.length > 0 ? (
          <CategoryExamsGridClient
            categoryName={catRow.name}
            shortLabel={catRow.name}
            searchPlaceholder={`Search ${catRow.name} exams...`}
            exams={categoryExams}
          />
        ) : (
          <div className="mt-6 rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-[#0E1324]">
              No active exams found in {catRow.name} yet.
            </p>
            <Link
              href="/exams"
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF6B00]"
            >
              Browse All Categories
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
