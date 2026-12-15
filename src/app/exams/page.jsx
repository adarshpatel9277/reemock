import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExamExplorerClient from '@/components/ExamExplorerClient';
import { createPublicClient } from '@/lib/supabase/public';
import { getCompetitiveExplorerData } from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Competitive Exam Explorer | ReeMock',
  description:
    'Browse 2026 verified Indian competitive exams by Category, Exam, Subject, and 50 numbered Mock Test slots.',
};

export default async function ExamsExplorerPage({ searchParams }) {
  const resolvedSearch = (await searchParams) || {};
  const db = createPublicClient();
  const { categories: rawCategories, exams: rawExams, subjects: rawSubjects, slotsIndex } =
    await getCompetitiveExplorerData(db);

  const subjectsByExamId = new Map();
  rawSubjects.forEach((s) => {
    if (!subjectsByExamId.has(s.exam_id)) subjectsByExamId.set(s.exam_id, []);
    subjectsByExamId.get(s.exam_id).push(s);
  });

  const examsByCatId = new Map();
  rawExams.forEach((ex) => {
    const enriched = {
      ...ex,
      subjects: subjectsByExamId.get(ex.id) ?? [],
    };
    if (!examsByCatId.has(ex.category_id)) examsByCatId.set(ex.category_id, []);
    examsByCatId.get(ex.category_id).push(enriched);
  });

  const categories = rawCategories
    .map((cat) => ({
      ...cat,
      exams: examsByCatId.get(cat.id) ?? [],
    }))
    .filter((cat) => cat.exams.length > 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <ExamExplorerClient
          categories={categories}
          slotsIndex={slotsIndex}
          initialCategorySlug={String(resolvedSearch?.category || '').trim()}
          initialExamSlug={String(resolvedSearch?.exam || '').trim()}
          initialSubjectSlug={String(resolvedSearch?.subject || '').trim()}
        />
      </main>
      <Footer />
    </div>
  );
}
