import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { BookOpen } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import CategoryExamsGridClient from '@/components/CategoryExamsGridClient';
import {
  canonicalSlug,
  getCachedCompetitiveExplorerData,
  matchesSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { category } = await params;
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
    return {
      title: `${legacyExam.name} Mock Tests`,
    };
  }
  return { title: 'Category Not Found' };
}

export default async function ExamCategoryPage({ params }) {
  const { category } = await params;

  const { categories, exams, subjects, mocks } =
    await getCachedCompetitiveExplorerData();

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
      const examMocks = mocks.filter((m) => m.exam_id === exam.id);
      return {
        id: exam.id,
        name: exam.name,
        description: exam.description || '',
        slugPath: canonicalSlug(exam.slug, exam.name),
        subjectCount: examSubjs.length,
        subjectNames: examSubjs.map((s) => s.name),
        mockCount: examMocks.length,
      };
    });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name },
          ]}
        />

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            Exam Category
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {catRow.name} Examinations
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Select an exam below to explore subjects, full-length mocks, and topic-wise practice tests.
          </p>
        </div>

        {categoryExams.length > 0 ? (
          <CategoryExamsGridClient
            categoryName={catRow.name}
            categorySlug={catSlug}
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
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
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
