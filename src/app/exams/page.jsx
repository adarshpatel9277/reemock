import { redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExamExplorerClient from '@/components/ExamExplorerClient';
import {
  buildEnrichedCategories,
  findCatalogCategoryBySlug,
  getCanonicalCategoryRouteSlug,
} from '@/lib/examCatalogBridge';
import {
  canonicalSlug,
  getCachedCompetitiveExplorerData,
  matchesSlug,
  toSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Competitive Exam Explorer | ReeMock',
  description:
    'Browse 2026 verified Indian competitive exams by Category, Exam, Subject, and numbered Mock Tests.',
};

function firstParam(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || '').trim();
}

export default async function ExamsExplorerPage({ searchParams }) {
  const [resolvedSearch, explorerData] = await Promise.all([
    searchParams,
    getCachedCompetitiveExplorerData(),
  ]);

  const {
    categories: rawCategories,
    exams: rawExams,
    subjects: rawSubjects,
    mocks: rawMocks,
    pyqMocks: rawPyqMocks,
    questionCountMap,
  } = explorerData;

  const rawCategory = firstParam(resolvedSearch?.category);
  const rawExam = firstParam(resolvedSearch?.exam);
  const rawSubject = firstParam(resolvedSearch?.subject);

  if (rawCategory || rawExam) {
    const catalogMatch = rawCategory
      ? findCatalogCategoryBySlug(rawCategory)
      : null;

    let catRow = rawCategory
      ? rawCategories.find((c) => matchesSlug(c, rawCategory, [c.name]))
      : null;

    const examRow = rawExam
      ? rawExams.find(
          (e) =>
            matchesSlug(e, rawExam, [e.name]) &&
            (!catRow || e.category_id === catRow.id)
        )
      : null;

    if (!catRow && examRow) {
      catRow = rawCategories.find((c) => c.id === examRow.category_id) || null;
    }

    const catSlug = catRow
      ? canonicalSlug(catRow.slug, catRow.name)
      : catalogMatch
        ? getCanonicalCategoryRouteSlug(catalogMatch)
        : toSlug(rawCategory);

    if (catSlug) {
      let targetPath = `/exams/${catSlug}`;
      const examSlug = examRow
        ? canonicalSlug(examRow.slug, examRow.name)
        : toSlug(rawExam);

      if (examSlug) {
        targetPath += `/${examSlug}`;
        if (rawSubject) {
          if (toSlug(rawSubject) === 'full') {
            targetPath += '/full';
          } else {
            const subjRow = examRow
              ? rawSubjects.find(
                  (s) =>
                    s.exam_id === examRow.id &&
                    matchesSlug(s, rawSubject, [s.name])
                )
              : null;
            const subjSlug = subjRow
              ? canonicalSlug(subjRow.slug, subjRow.name)
              : toSlug(rawSubject);
            if (subjSlug) targetPath += `/${subjSlug}`;
          }
        }
      }

      redirect(targetPath);
    }
  }

  const enrichedCategories = buildEnrichedCategories({
    dbCategories: rawCategories,
    dbExams: rawExams,
    dbMocks: rawMocks,
    dbPyqMocks: rawPyqMocks,
    dbSubjects: rawSubjects,
    questionCountMap,
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <ExamExplorerClient categories={enrichedCategories} />
      </main>
      <Footer />
    </div>
  );
}
