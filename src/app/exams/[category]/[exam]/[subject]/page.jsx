import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Play } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import {
  canonicalSlug,
  decodeSlug,
  getCachedCompetitiveExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

function resolveExamAndSubject({ categories, exams, subjects }, category, exam, subject) {
  const catRow = categories.find((c) => matchesSlug(c, category, [c.name]));
  const examRow = exams.find(
    (e) =>
      matchesSlug(e, exam, [e.name]) && (!catRow || e.category_id === catRow.id)
  );
  if (!catRow || !examRow) return { catRow: null, examRow: null, subjectRow: null };

  const isFull = decodeSlug(subject) === 'full';
  const subjectRow = isFull
    ? { id: 'full', name: 'Full-Length Mocks', slug: 'full' }
    : subjects.find(
        (s) => s.exam_id === examRow.id && matchesSlug(s, subject, [s.name])
      );
  return { catRow, examRow, subjectRow: subjectRow || null };
}

export async function generateMetadata({ params }) {
  const { category, exam, subject } = await params;
  const data = await getCachedCompetitiveExplorerData();
  const { catRow, examRow, subjectRow } = resolveExamAndSubject(
    data,
    category,
    exam,
    subject
  );
  if (!catRow || !examRow || !subjectRow) {
    return { title: 'Subject Not Found | ReeMock' };
  }
  return {
    title:
      subjectRow.id === 'full'
        ? `${examRow.name} Full-Length Mocks | ReeMock`
        : `${examRow.name} ${subjectRow.name} Mocks | ReeMock`,
    description: `Practice 50 unlocked ${subjectRow.name} mock test slots for ${examRow.name} in fullscreen bilingual CBT mode.`,
  };
}

export default async function ExamSubjectSlotsPage({ params }) {
  const { category, exam, subject } = await params;
  const data = await getCachedCompetitiveExplorerData();
  const { catRow, examRow, subjectRow } = resolveExamAndSubject(
    data,
    category,
    exam,
    subject
  );
  if (!catRow || !examRow || !subjectRow) {
    notFound();
  }

  const catSlug = canonicalSlug(catRow.slug, catRow.name);
  const examSlug = canonicalSlug(examRow.slug, examRow.name);
  const slotsBucket = data.slotsIndex?.[examRow.id]?.[subjectRow.id] || {};
  const slots = Array.from({ length: 50 }, (_, idx) => {
    const slotNum = idx + 1;
    const matched = slotsBucket[slotNum] || null;
    return {
      slotNum,
      code: `#${String(slotNum).padStart(3, '0')}`,
      test: matched,
    };
  });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name, href: `/exams/${catSlug}` },
            { label: examRow.name, href: `/exams/${catSlug}/${examSlug}` },
            { label: subjectRow.name },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            {examRow.name} • Subject Practice
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {subjectRow.name} — 50 Practice Slots
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            All 50 slots are unlocked for practice. Click any live slot to launch the fullscreen bilingual CBT exam room, or practice from the question bank.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {slots.map(({ slotNum, code, test }) => {
            const href = test
              ? `/test/${test.id}`
              : subjectRow.id === 'full'
                ? `/practice?exam=${encodeURIComponent(examRow.id)}`
                : `/practice?exam=${encodeURIComponent(examRow.id)}&section=${encodeURIComponent(subjectRow.name)}`;
            return (
              <Link
                key={slotNum}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0E1324]">
                      Slot {code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        test
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F3F8FF] text-[#0E1324]'
                      }`}
                    >
                      {test ? 'Live' : 'Open'}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug text-slate-700">
                    {test
                      ? test.title
                      : `${subjectRow.name} Practice Set ${code}`}
                  </p>
                  {test && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {test.questionCount > 0 ? `${test.questionCount} Qs • ` : ''}
                      {test.duration_minutes} min
                    </p>
                  )}
                </div>

                <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00] group-hover:underline">
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Slot</span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
