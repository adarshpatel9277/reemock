import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import {
  canonicalSlug,
  getCategoryMockCounts,
  getCompetitiveCatalogMeta,
  matchesSlug,
} from '@/lib/explorerData';

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { category } = await params;
  const { categories, exams } = await getCompetitiveCatalogMeta();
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

  const { categories, exams, subjects } = await getCompetitiveCatalogMeta();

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
  const categoryExams = exams.filter((e) => e.category_id === catRow.id);
  const mockCountsByExamId = await getCategoryMockCounts(
    categoryExams.map((e) => e.id)
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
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
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryExams.map((exam) => {
              const examSubjs = subjects.filter((s) => s.exam_id === exam.id);
              const examMockCount = Number(mockCountsByExamId?.[exam.id] || 0);
              return (
                <Link
                  key={exam.id}
                  href={`/exams/${catSlug}/${canonicalSlug(exam.slug, exam.name)}`}
                  prefetch={false}
                  className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#F3F8FF] px-2.5 py-1 text-xs font-bold text-[#0E1324]">
                        {catRow.name}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {examMockCount} Mocks
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                      {exam.name}
                    </h2>
                    {exam.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[#FF6B00]" />
                      {examSubjs.length > 0 ? `${examSubjs.length} Subjects` : 'All Subjects'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#FF6B00]">
                      Explore <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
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
