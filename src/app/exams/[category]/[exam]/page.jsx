import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { BookOpen } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerModeView from '@/components/ExplorerModeView';
import SyllabusDrawerTrigger from '@/components/SyllabusDrawerTrigger';
import {
  findCatalogCategoryBySlug,
  findCatalogSubExam,
  getCanonicalCategoryRouteSlug,
  getCategoryShortLabel,
  getMappedDbSlug,
} from '@/lib/examCatalogBridge';
import { getCategoryPassKey } from '@/lib/pass-access';
import { getExamPatternPills } from '@/lib/catalogData';
import {
  buildPyqCards,
  canonicalSlug,
  getCachedCompetitiveExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

function buildDrawerCategoryMeta(catalogCat) {
  if (!catalogCat) return null;
  return {
    id: catalogCat.id,
    name: catalogCat.name,
    shortCode: catalogCat.shortCode,
    shortLabel: getCategoryShortLabel(catalogCat),
    logoBg: catalogCat.logoBg,
    logoColor: catalogCat.logoColor,
    pdfRef: catalogCat.pdfRef,
    routeHref: `/exams/${getCanonicalCategoryRouteSlug(catalogCat)}`,
  };
}

function buildPatternPillsFromCatalog(subExam) {
  if (!subExam) return [];
  const pills = [];
  if (subExam.questions) pills.push(`Qs: ${subExam.questions}`);
  if (subExam.marks) pills.push(`Marks: ${subExam.marks}`);
  if (subExam.duration) pills.push(`Time: ${subExam.duration}`);
  if (subExam.negativeMarking) pills.push(`Neg: ${subExam.negativeMarking}`);
  return pills;
}

export async function generateMetadata({ params }) {
  const { category, exam } = await params;
  const { categories, exams } = await getCachedCompetitiveExplorerData();
  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  const mappedDbSlug = getMappedDbSlug(exam);
  const examRow = exams.find(
    (e) =>
      (matchesSlug(e, exam, [e.name]) ||
        (mappedDbSlug && matchesSlug(e, mappedDbSlug, [e.name]))) &&
      (!catRow || e.category_id === catRow.id)
  );
  const catalogCat = findCatalogCategoryBySlug(category);
  const catalogMatch = findCatalogSubExam(catalogCat, exam);

  if (examRow) {
    return {
      title: `${examRow.name} Mock Tests & PYQs | ReeMock`,
      description:
        examRow.description ||
        `Practice ${examRow.name} full-length mocks, year-wise PYQ papers, and subject-wise practice mocks.`,
    };
  }
  if (catalogMatch?.subExam) {
    return {
      title: `${catalogMatch.subExam.name} Mock Tests & 2026 Syllabus | ReeMock`,
      description: `Explore ${catalogMatch.subExam.name} 2026 exam pattern, negative marking, qualifying cutoffs, and bilingual syllabus.`,
    };
  }
  return { title: 'Exam Not Found | ReeMock' };
}

export default async function ExamDetailExplorerPage({ params, searchParams }) {
  const [{ category, exam }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const {
    categories,
    exams,
    subjects,
    mocks,
    pyqMocks,
    questionCountMap,
    slotsIndex,
  } = await getCachedCompetitiveExplorerData();

  const catalogCat = findCatalogCategoryBySlug(category);
  const canonicalCatRoute = catalogCat
    ? getCanonicalCategoryRouteSlug(catalogCat)
    : category;

  const catRow =
    categories.find((c) => matchesSlug(c, category, [c.name])) ||
    categories.find((c) => matchesSlug(c, canonicalCatRoute, [c.name])) ||
    null;

  // Map catalog slug (e.g. 'ibps-po') to live DB slug (e.g. 'ibps-po-prelims') if needed.
  const mappedDbSlug = getMappedDbSlug(exam);
  const examRow = exams.find(
    (e) =>
      (matchesSlug(e, exam, [e.name]) ||
        (mappedDbSlug && matchesSlug(e, mappedDbSlug, [e.name]))) &&
      (!catRow || e.category_id === catRow.id)
  );

  const catalogMatch = findCatalogSubExam(
    catalogCat,
    examRow ? examRow.slug : exam
  );

  // If the user hit a catalog alias slug that maps to a live DB exam (e.g. /exams/banking/ibps-po),
  // redirect cleanly to the canonical URL? Actually redirect only category alias; keep examSlug clean!
  if (
    catalogCat &&
    String(category || '').toLowerCase() !== canonicalCatRoute
  ) {
    const targetExam = examRow
      ? canonicalSlug(examRow.slug, examRow.name)
      : exam;
    redirect(`/exams/${canonicalCatRoute}/${targetExam}`);
  }

  // Case 1: Catalog 2026 sub-exam exists, but ZERO live DB mocks are published yet (monochrome empty state + Full Syllabus Drawer)
  if (!examRow) {
    if (!catalogMatch?.subExam) {
      notFound();
    }

    const catInfo = catalogMatch.category;
    const subInfo = catalogMatch.subExam;
    const catSlug = getCanonicalCategoryRouteSlug(catInfo);
    const drawerCat = buildDrawerCategoryMeta(catInfo);
    const pills = buildPatternPillsFromCatalog(subInfo);

    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
        <Navbar />
        <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6">
          <ExplorerBreadcrumb
            items={[
              { label: 'Exams', href: '/exams' },
              { label: catInfo.name, href: `/exams/${catSlug}` },
              { label: subInfo.name },
            ]}
          />

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {getCategoryShortLabel(catInfo)} Examination
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                  {subInfo.name}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {subInfo.stages}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SyllabusDrawerTrigger
                  category={drawerCat}
                  subExam={subInfo}
                  label="Full Syllabus & Pattern"
                />
                <Link
                  href={`/exams/${catSlug}`}
                  className="inline-flex h-9 items-center rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#0E1324] transition hover:border-[#0E1324]"
                >
                  All {getCategoryShortLabel(catInfo)} Exams
                </Link>
              </div>
            </div>

            {pills.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {pills.map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex h-7 items-center whitespace-nowrap rounded border border-[#E2E8F0] bg-white px-2.5 text-[11px] font-medium text-[#0E1324]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-extrabold text-[#0E1324]">
              No Live Mocks Published Yet for {subInfo.name}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              No live bilingual question sets have been published for this exam
              yet. Open the complete 2026 Syllabus &amp; Pattern guide to start
              preparing, or browse live exams in {catInfo.name}.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <SyllabusDrawerTrigger
                category={drawerCat}
                subExam={subInfo}
                label="Full Syllabus & Pattern"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0E1324] px-4 text-xs font-bold text-white transition hover:bg-slate-800"
              />
              <Link
                href={`/exams/${catSlug}`}
                className="inline-flex h-9 items-center rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#0E1324] transition hover:border-[#0E1324]"
              >
                Explore {getCategoryShortLabel(catInfo)} Exams
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Case 2: Live Supabase Exam with deduplicated Mocks, PYQs & Subjects + Syllabus Drawer
  if (!catRow) {
    notFound();
  }

  const catSlug = canonicalSlug(catRow.slug, catRow.name);
  const examSlug = canonicalSlug(examRow.slug, examRow.name);
  const patternPills = getExamPatternPills(examRow);
  const drawerCat = catalogMatch?.category
    ? buildDrawerCategoryMeta(catalogMatch.category)
    : null;
  const drawerSubExam = catalogMatch?.subExam || null;

  const examSubjects = subjects
    .filter((s) => s.exam_id === examRow.id)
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
    .filter((m) => m.exam_id === examRow.id && Number(m.questionCount || 0) > 0)
    .map((m) => ({
      ...m,
      questionCount: Number(m.questionCount ?? questionCountMap.get(m.id) ?? 0),
    }))
    .sort((a, b) => Number(b.questionCount || 0) - Number(a.questionCount || 0));

  const examPyqMocks = pyqMocks.filter(
    (m) => m.exam_id === examRow.id && Number(m.questionCount || 0) > 0
  );
  const pyqCards = buildPyqCards({
    pyqMocks: examPyqMocks,
    questionCountMap,
    fallbackSubjectLabel: examRow.name,
  });

  const initialTab = resolvedSearch?.tab ? String(resolvedSearch.tab) : 'mocks';
  const initialYear = resolvedSearch?.year ? String(resolvedSearch.year) : 'all';
  const displayCatName = catalogCat?.name || catRow.name;
  const displayShortLabel = catalogCat
    ? getCategoryShortLabel(catalogCat)
    : catRow.name;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: displayCatName, href: `/exams/${catSlug}` },
            { label: examRow.name },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                {displayCatName} Examination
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

            <div className="flex flex-wrap items-center gap-2">
              {drawerCat && drawerSubExam && (
                <SyllabusDrawerTrigger
                  category={drawerCat}
                  subExam={drawerSubExam}
                  label="Full Syllabus & Pattern"
                />
              )}
              <Link
                href={`/exams/${catSlug}`}
                className="inline-flex h-9 items-center rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                All {displayShortLabel} Exams
              </Link>
            </div>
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
          targetTitle={`${displayCatName} — ${examRow.name}`}
          emptyMocksHint={`Explore ${examSubjects.length} subjects for topic-wise practice tests or switch to Year-Wise PYQs.`}
        />
      </main>
      <Footer />
    </div>
  );
}
