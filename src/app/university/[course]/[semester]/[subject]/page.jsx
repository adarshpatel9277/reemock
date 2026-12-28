import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Play } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import PracticeMockList from '@/components/PracticeMockList';
import GatedStartButton from '@/components/GatedStartButton';
import { getCoursePassKey } from '@/lib/pass-access';
import {
  canonicalSlug,
  formatSemesterSlug,
  getUniversityCatalogMeta,
  getUniversitySubjectExplorerData,
  matchesSlug,
  parseSemesterNumber,
} from '@/lib/explorerData';

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { course, semester, subject } = await params;
  const { courses, semesters, subjects } = await getUniversityCatalogMeta();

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
  const subjRow = semRow
    ? subjects.find(
        (s) => s.semester_id === semRow.id && matchesSlug(s, subject, [s.name])
      )
    : null;

  if (!courseRow || !semRow || !subjRow) {
    return { title: 'Subject Not Found | ReeMock' };
  }
  const courseCode = courseRow.short_code || courseRow.name;
  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  return {
    title: `${subjRow.name} — ${courseCode} Sem ${semRow.semester_number} | ReeMock`,
    description: isEven
      ? `Practice 50 unlocked MCQ mocks with zero negative marking for ${subjRow.name} (${courseCode} Semester ${semRow.semester_number}).`
      : `Study expected theory questions and model answers for ${subjRow.name} (${courseCode} Semester ${semRow.semester_number}).`,
  };
}

export default async function UniversitySubjectPage({ params }) {
  const { course, semester, subject } = await params;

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

  const subjRow = subjects.find(
    (s) => s.semester_id === semRow.id && matchesSlug(s, subject, [s.name])
  );
  if (!subjRow) notFound();

  const courseSlug = canonicalSlug(
    courseRow.slug,
    courseRow.short_code || courseRow.name
  );
  const semSlug = formatSemesterSlug(semRow.semester_number);
  const isEven = semRow.semester_number % 2 === 0 || semRow.exam_mode === 'mcq';
  const { theoryQuestions, slotsIndex } = await getUniversitySubjectExplorerData(
    subjRow.id,
    { includeTheory: !isEven }
  );
  const requiredPassKey = getCoursePassKey(courseSlug);
  const targetTitle = `${courseRow.short_code || courseRow.name} — Sem ${semRow.semester_number}`;
  const slotsBucket = slotsIndex?.[subjRow.id] || {};
  const modelPaperSlots = Object.entries(slotsBucket)
    .map(([slotNum, test]) => ({ slotNum: Number(slotNum), test }))
    .filter(({ slotNum, test }) => slotNum >= 1 && slotNum <= 5 && test?.id)
    .sort((a, b) => a.slotNum - b.slotNum);
  const subjectTheory = theoryQuestions.filter(
    (q) => (q.university_subject_id || q.subject_id) === subjRow.id
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'University', href: '/university' },
            { label: courseRow.short_code || courseRow.name, href: `/university/${courseSlug}` },
            { label: `Semester ${semRow.semester_number}`, href: `/university/${courseSlug}/${semSlug}` },
            { label: subjRow.name },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            {courseRow.short_code} • Semester {semRow.semester_number}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {isEven ? `${subjRow.name} — 50 Practice Mocks` : subjRow.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isEven
              ? 'All mocks are unlocked for practice. Click Start Mock on any live test to launch the fullscreen bilingual CBT exam room, or practice from the question bank.'
              : 'Expected Theory Questions & Answers for Semester Exam preparation.'}
          </p>
        </div>

        {isEven ? (
          <PracticeMockList
            subjectName={subjRow.name}
            mocksByNumber={slotsBucket}
            defaultMeta="0 Negative"
            zeroNegativeMeta={true}
            requiredPassKey={requiredPassKey}
            targetTitle={targetTitle}
            practiceHref={`/practice?subject=${encodeURIComponent(subjRow.name)}`}
            appendSlotParam={true}
          />
        ) : (
          <div className="mt-6 space-y-4">
            {subjectTheory.length > 0 ? (
              subjectTheory.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-[#FF6B00]">
                    Expected Question #{idx + 1}
                  </p>
                    <h2 className="mt-1.5 text-base font-bold text-[#0E1324]">
                      {q.question_en || q.question_text || q.question}
                    </h2>
                    {(q.model_answer_en || q.answer_text || q.answer) && (
                      <p className="mt-3 whitespace-pre-line rounded-md bg-[#F8FAFC] p-4 text-sm leading-relaxed text-slate-700">
                        {q.model_answer_en || q.answer_text || q.answer}
                      </p>
                    )}
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center text-sm text-slate-600">
                Expected theory questions and model answers for {subjRow.name} will appear here once published.
              </div>
            )}

            {modelPaperSlots.length > 0 && (
              <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
                <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                  <h2 className="text-sm font-extrabold text-[#0E1324]">
                    University Model Papers
                  </h2>
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {modelPaperSlots.map(({ slotNum, test }, idx) => {
                    const code = `#${String(idx + 1).padStart(3, '0')}`;
                    return (
                      <div
                        key={slotNum}
                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="inline-flex w-[64px] shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-semibold text-[#64748B]">
                            {code}
                          </span>
                          <p className="truncate text-sm font-bold text-[#0E1324]">
                            {test.title || `${subjRow.name} Model Paper ${code}`}
                          </p>
                        </div>
                        <GatedStartButton
                          href={`/test/${test.id}`}
                          requiredPassKey={requiredPassKey}
                          targetTitle={targetTitle}
                          className="inline-flex shrink-0 items-center gap-1.5 self-end rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00] sm:self-center"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>Start Mock</span>
                        </GatedStartButton>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
