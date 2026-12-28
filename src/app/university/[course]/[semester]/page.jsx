import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerModeView from '@/components/ExplorerModeView';
import { getCoursePassKey } from '@/lib/pass-access';
import {
  buildPyqCards,
  canonicalSlug,
  formatSemesterSlug,
  getUniversityCatalogMeta,
  getUniversitySemesterExplorerData,
  matchesSlug,
  parseSemesterNumber,
} from '@/lib/explorerData';

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { course, semester } = await params;
  const { courses, semesters } = await getUniversityCatalogMeta();
  const courseRow = courses.find((c) =>
    matchesSlug(c, course, [c.short_code, c.name])
  );
  const semNum = parseSemesterNumber(semester);
  const semRow =
    courseRow && semNum
      ? semesters.find(
          (s) => s.course_id === courseRow.id && s.semester_number === semNum
        )
      : null;

  if (!courseRow || !semRow) {
    return { title: 'Semester Not Found | ReeMock' };
  }
  const courseCode = courseRow.short_code || courseRow.name;
  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  return {
    title: `${courseCode} Sem ${semRow.semester_number} — ${isEven ? 'MCQ Mocks' : 'Theory Q&A'} | ReeMock`,
    description: `Explore subjects, ${isEven ? 'MCQ mock tests' : 'expected theory questions'}, and PYQs for ${courseRow.name} Semester ${semRow.semester_number}.`,
  };
}

export default async function UniversitySemesterPage({ params, searchParams }) {
  const [{ course, semester }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const { courses, semesters, subjects } = await getUniversityCatalogMeta();

  const courseRow = courses.find((c) =>
    matchesSlug(c, course, [c.short_code, c.name])
  );
  if (!courseRow) notFound();

  const semNum = parseSemesterNumber(semester);
  if (!semNum) notFound();
  const semRow = semesters.find(
    (s) => s.course_id === courseRow.id && s.semester_number === semNum
  );
  if (!semRow) notFound();

  const courseSlug = canonicalSlug(
    courseRow.slug,
    courseRow.short_code || courseRow.name
  );
  const semSlug = formatSemesterSlug(semRow.semester_number);
  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  const semSubjectsRaw = subjects.filter((s) => s.semester_id === semRow.id);
  const semSubjectIds = semSubjectsRaw.map((s) => s.id);
  const semSubjectIdSet = new Set(semSubjectIds);

  const { mocks, pyqMocks, theoryQuestions, questionCountMap, slotsIndex } =
    await getUniversitySemesterExplorerData(semSubjectIds, {
      includeTheory: !isEven,
    });

  const semSubjects = semSubjectsRaw.map((s) => {
    const slug = canonicalSlug(s.slug, s.name);
    const bucket = slotsIndex?.[s.id] || {};
    const liveCount = Object.values(bucket).filter(
      (t) => Number(t?.questionCount || 0) > 0
    ).length;
    return {
      ...s,
      slug,
      badge: isEven ? 'MCQ · 0 Negative' : 'Theory Q&A',
      slotCountLabel: isEven
        ? 'MCQ Practice Mocks'
        : 'Expected Theory Q&A + Model Papers',
      liveCount,
    };
  });

  const semMocks = mocks
    .filter((m) => semSubjectIdSet.has(m.university_subject_id))
    .map((m) => ({
      ...m,
      questionCount: m.questionCount ?? questionCountMap.get(m.id) ?? 0,
    }))
    .sort((a, b) => Number(b.questionCount || 0) - Number(a.questionCount || 0));

  const semTheory = !isEven
    ? theoryQuestions.filter((q) =>
        semSubjectIdSet.has(q.university_subject_id || q.subject_id)
      )
    : [];

  const semPyqMocks = pyqMocks.filter((m) =>
    semSubjectIdSet.has(m.university_subject_id)
  );
  const pyqCards = buildPyqCards({
    pyqMocks: semPyqMocks,
    questionCountMap,
    fallbackSubjectLabel: `${courseRow.short_code || courseRow.name} Sem ${semRow.semester_number}`,
  });

  const initialTab = resolvedSearch?.tab ? String(resolvedSearch.tab) : 'mocks';
  const initialYear = resolvedSearch?.year ? String(resolvedSearch.year) : 'all';
  const courseCode = courseRow.short_code || courseRow.name;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'University', href: '/university' },
            { label: courseCode, href: `/university/${courseSlug}` },
            { label: `Semester ${semRow.semester_number}` },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                  {courseCode} • NEP-2020 Degree Program
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isEven
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-orange-50 text-[#FF6B00]'
                  }`}
                >
                  {isEven ? 'Even Sem: MCQ · 0 Negative' : 'Odd Sem: Theory Q&A'}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                {courseRow.name} — {semRow.title || `Semester ${semRow.semester_number}`}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {isEven
                  ? 'Practice semester mock tests, attempt Year-Wise Previous Question Papers in Fullscreen CBT mode, or explore subject-wise practice tests.'
                  : 'Study Expected Theory Q&A, attempt model papers, or practice Year-Wise University PYQ papers in CBT mode.'}
              </p>
            </div>

            <Link
              href={`/university/${courseSlug}`}
              className="rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              All {courseCode} Semesters
            </Link>
          </div>
        </div>

        <ExplorerModeView
          initialTab={initialTab}
          initialYear={initialYear}
          mocks={semMocks}
          pyqCards={pyqCards}
          subjects={semSubjects}
          subjectHrefBase={`/university/${courseSlug}/${semSlug}`}
          practiceHref="/practice"
          requiredPassKey={getCoursePassKey(courseSlug)}
          targetTitle={`${courseCode} — Sem ${semRow.semester_number}`}
          isUniversityOddTheory={!isEven}
          theoryQuestions={semTheory}
          emptyMocksHint={`Open the PYQ (Year-Wise) tab for ${courseCode} Semester ${semRow.semester_number} papers or select a Subject for 50 unlocked practice mocks.`}
        />
      </main>
      <Footer />
    </div>
  );
}
