import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExamExplorerClient from '@/components/ExamExplorerClient';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  buildCompetitiveSlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Competitive Exam Explorer | ReeMock',
  description:
    'Browse 2026 verified Indian competitive exams by Category, Exam, Subject, and 50 numbered Mock Test slots.',
};

export default async function ExamsExplorerPage({ searchParams }) {
  const [resolvedSearch, supabase] = await Promise.all([
    searchParams,
    createClient(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes, subjRes, mocksRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select(
        'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json'
      )
      .eq('is_active', true)
      .order('name', { ascending: true }),
    db
      .from('exam_subjects')
      .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
      .order('sort_order', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, exam_id, exam_subject_id, university_subject_id, slot_number, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, is_published'
      )
      .eq('is_published', true)
      .is('university_subject_id', null)
      .not('exam_id', 'is', null),
  ]);

  const rawCategories = catRes.data ?? [];
  const rawExams = examRes.data ?? [];
  const rawSubjects = subjRes.data ?? [];
  const rawMocks = mocksRes.data ?? [];

  const testIds = rawMocks.map((m) => m.id);
  const questionCountMap = await getQuestionCountsByTestId(db, testIds);
  const slotsIndex = buildCompetitiveSlotsIndex(
    rawMocks,
    rawSubjects,
    questionCountMap
  );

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
