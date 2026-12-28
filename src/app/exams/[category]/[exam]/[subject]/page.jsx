import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import PracticeMockList from '@/components/PracticeMockList';
import { getCategoryPassKey } from '@/lib/pass-access';
import {
  canonicalSlug,
  decodeSlug,
  getCompetitiveCatalogMeta,
  getExamExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const revalidate = 3600;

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
  const data = await getCompetitiveCatalogMeta();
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
    description: `Practice 50 unlocked ${subjectRow.name} mocks for ${examRow.name} in fullscreen bilingual CBT mode.`,
  };
}

export default async function ExamSubjectMocksPage({ params }) {
  const { category, exam, subject } = await params;
  const data = await getCompetitiveCatalogMeta();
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
  const examSubjects = data.subjects.filter((s) => s.exam_id === examRow.id);
  const { slotsIndex } = await getExamExplorerData(examRow.id, examSubjects);
  const mocksBucket = slotsIndex?.[examRow.id]?.[subjectRow.id] || {};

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

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            {examRow.name} • Subject Practice
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {subjectRow.name} — 50 Practice Mocks
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            All mocks are unlocked for practice. Click Start Mock on any live test to launch the fullscreen bilingual CBT exam room, or practice from the question bank.
          </p>
        </div>

        <PracticeMockList
          subjectName={subjectRow.name}
          mocksByNumber={mocksBucket}
          defaultMeta="Bilingual"
          requiredPassKey={getCategoryPassKey(catSlug)}
          targetTitle={`${catRow.name} — ${examRow.name}`}
          practiceHref={
            subjectRow.id === 'full'
              ? `/practice?exam=${encodeURIComponent(examRow.id)}`
              : `/practice?exam=${encodeURIComponent(examRow.id)}&section=${encodeURIComponent(subjectRow.name)}`
          }
        />
      </main>
      <Footer />
    </div>
  );
}
