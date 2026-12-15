import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerModeView from '@/components/ExplorerModeView';
import { createPublicClient } from '@/lib/supabase/public';
import {
  buildPyqCards,
  decodeSlug,
  getUniversityExplorerData,
  matchUniversityMaterialsForSemester,
  toSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function UniversitySemesterPage({ params, searchParams }) {
  const [{ course, semester }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);
  const cleanCourse = decodeSlug(course);
  const cleanSemester = decodeSlug(semester);

  const db = createPublicClient();
  const {
    courses,
    semesters,
    subjects,
    theoryQuestions,
    mocks,
    pyqMocks,
    pyqMaterials,
    questionCountMap,
    slotsIndex,
  } = await getUniversityExplorerData(db);

  const courseRow = courses.find(
    (c) =>
      decodeSlug(c.slug) === cleanCourse ||
      toSlug(c.short_code) === cleanCourse ||
      toSlug(c.name) === cleanCourse
  );
  if (!courseRow) notFound();

  const semNum = Number(cleanSemester.replace(/^semester-/i, ''));
  if (!Number.isFinite(semNum) || semNum <= 0) notFound();
  const semRow = semesters.find(
    (s) => s.course_id === courseRow.id && s.semester_number === semNum
  );
  if (!semRow) notFound();

  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  const semSubjectsRaw = subjects.filter((s) => s.semester_id === semRow.id);
  const semSubjectIdSet = new Set(semSubjectsRaw.map((s) => s.id));

  const semSubjects = semSubjectsRaw.map((s) => {
    const slug = s.slug || toSlug(s.name);
    const bucket = slotsIndex?.[s.id] || {};
    const liveCount = Object.values(bucket).filter(
      (t) => Number(t?.questionCount || 0) > 0
    ).length;
    return {
      ...s,
      slug,
      badge: isEven ? 'MCQ · 0 Negative' : 'Theory Q&A',
      slotCountLabel: isEven
        ? '50 Unlocked MCQ Slots'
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
  const semPyqMaterials = matchUniversityMaterialsForSemester(
    pyqMaterials,
    courseRow,
    semRow
  );
  const pyqCards = buildPyqCards({
    pyqMocks: semPyqMocks,
    pyqMaterials: semPyqMaterials,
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
            { label: courseCode, href: `/university/${courseRow.slug}` },
            { label: `Semester ${semRow.semester_number}` },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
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
                  ? 'Practice semester mock tests, attempt Year-Wise Previous Question Papers in Fullscreen CBT mode, or open 50 unlocked slots per subject.'
                  : 'Study Expected Theory Q&A, attempt model papers, or download/view Year-Wise University PYQs.'}
              </p>
            </div>

            <Link
              href={`/university/${courseRow.slug}`}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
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
          subjectHrefBase={`/university/${courseRow.slug}/semester-${semRow.semester_number}`}
          practiceHref="/practice"
          isUniversityOddTheory={!isEven}
          theoryQuestions={semTheory}
          emptyMocksHint={`Open the PYQ (Year-Wise) tab for ${courseCode} Semester ${semRow.semester_number} papers or select a Subject for 50 unlocked practice slots.`}
        />
      </main>
      <Footer />
    </div>
  );
}
