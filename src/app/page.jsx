import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/home/HeroSection';
import ExamSelectionBar from '@/components/home/ExamSelectionBar';
import UniversityCoursesBar from '@/components/home/UniversityCoursesBar';
import FeaturesSection from '@/components/home/FeaturesSection';
import PopularTestsSection from '@/components/home/PopularTestsSection';
import PlatformHighlights from '@/components/home/PlatformHighlights';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const POPULAR_TEST_SELECT =
  'id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, exams(name, slug)';

export default async function HomePage() {
  let categories = [];
  let universityCourses = [];
  let popularTests = [];
  let liveTests = [];
  let batches = [];
  let testimonials = [];

  try {
    const supabase = await createClient();
    const fallback = hasServiceRoleKey() ? createAdminClient() : null;

    const [catRes, uniRes, testRes, liveRes, batchRes, testimonialRes] =
      await Promise.all([
        supabase
          .from('exam_categories')
          .select(
            'id, name, slug, display_order, exams(id, name, slug, description, is_active)'
          )
          .order('display_order', { ascending: true }),
        supabase
          .from('university_courses')
          .select('id, name, slug, short_code, total_semesters, sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('mock_tests')
          .select(`${POPULAR_TEST_SELECT}, test_type, questions(count), mock_test_questions(count)`)
          .eq('is_published', true)
          .is('university_subject_id', null)
          .order('is_free', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('mock_tests')
          .select(
            'id, title, duration_minutes, live_starts_at, live_ends_at, exams(name)'
          )
          .eq('is_live', true)
          .eq('is_published', true)
          .order('live_starts_at', { ascending: true })
          .limit(3),
        supabase
          .from('batches')
          .select('*, exams(name)')
          .eq('is_published', true)
          .order('plan_type', { ascending: false })
          .order('price_inr', { ascending: true })
          .limit(4),
        supabase
          .from('testimonials')
          .select('id, student_name, exam_cleared, rank_or_score, message')
          .eq('is_featured', true)
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

    categories = catRes.data ?? [];
    universityCourses = uniRes.data ?? [];
    let rawPopularTests = testRes.data ?? [];
    liveTests = liveRes.data ?? [];
    batches = batchRes.data ?? [];
    testimonials = testimonialRes.data ?? [];

    if (
      fallback &&
      (catRes.error ||
        uniRes.error ||
        testRes.error ||
        liveRes.error ||
        batchRes.error ||
        testimonialRes.error)
    ) {
      const [c2, u2, t2, l2, b2, ts2] = await Promise.all([
        catRes.error
          ? fallback
              .from('exam_categories')
              .select(
                'id, name, slug, display_order, exams(id, name, slug, description, is_active)'
              )
              .order('display_order', { ascending: true })
          : Promise.resolve(catRes),
        uniRes.error
          ? fallback
              .from('university_courses')
              .select('id, name, slug, short_code, total_semesters, sort_order')
              .eq('is_active', true)
              .order('sort_order', { ascending: true })
          : Promise.resolve(uniRes),
        testRes.error
          ? fallback
              .from('mock_tests')
              .select(`${POPULAR_TEST_SELECT}, questions(count)`)
              .eq('is_published', true)
              .is('university_subject_id', null)
              .order('is_free', { ascending: false })
              .order('created_at', { ascending: false })
              .limit(4)
          : Promise.resolve(testRes),
        liveRes.error
          ? fallback
              .from('mock_tests')
              .select(
                'id, title, duration_minutes, live_starts_at, live_ends_at, exams(name)'
              )
              .eq('is_live', true)
              .eq('is_published', true)
              .order('live_starts_at', { ascending: true })
              .limit(3)
          : Promise.resolve(liveRes),
        batchRes.error
          ? fallback
              .from('batches')
              .select('*, exams(name)')
              .eq('is_published', true)
              .order('plan_type', { ascending: false })
              .order('price_inr', { ascending: true })
              .limit(4)
          : Promise.resolve(batchRes),
        testimonialRes.error
          ? fallback
              .from('testimonials')
              .select('id, student_name, exam_cleared, rank_or_score, message')
              .eq('is_featured', true)
              .order('created_at', { ascending: false })
              .limit(6)
          : Promise.resolve(testimonialRes),
      ]);
      categories = c2.data ?? [];
      universityCourses = u2.data ?? [];
      rawPopularTests = t2.data ?? [];
      liveTests = l2.data ?? [];
      batches = b2.data ?? [];
      testimonials = ts2.data ?? [];
    }

    // Fallback without embedded count if relationship count errored
    if (testRes.error && rawPopularTests.length === 0) {
      const readClient = fallback ?? supabase;
      const plainRes = await readClient
        .from('mock_tests')
        .select(POPULAR_TEST_SELECT)
        .eq('is_published', true)
        .order('is_free', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(4);

      if (!plainRes.error && plainRes.data) {
        const counts = await Promise.all(
          plainRes.data.map((t) =>
            readClient
              .from('questions')
              .select('id', { count: 'exact', head: true })
              .eq('test_id', t.id)
          )
        );
        rawPopularTests = plainRes.data.map((t, i) => ({
          ...t,
          questions: [{ count: counts[i]?.count ?? 0 }],
        }));
      }
    }

    const typeRank = { full_mock: 0, sectional: 1, pyq_mock: 2, topic: 3 };
    popularTests = [...rawPopularTests]
      .sort((a, b) => (typeRank[a.test_type] ?? 4) - (typeRank[b.test_type] ?? 4))
      .slice(0, 4)
      .map((t) => ({
        ...t,
        questionCount: Math.max(
          Array.isArray(t.questions) ? Number(t.questions[0]?.count ?? 0) : 0,
          Array.isArray(t.mock_test_questions) ? Number(t.mock_test_questions[0]?.count ?? 0) : 0
        ),
      }));
  } catch {
    categories = [];
    popularTests = [];
    liveTests = [];
    batches = [];
    testimonials = [];
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#101827]">
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <ExamSelectionBar categories={categories} />
        <UniversityCoursesBar courses={universityCourses} />
        <FeaturesSection />
        <PopularTestsSection tests={popularTests} />
        <PlatformHighlights
          liveTests={liveTests}
          batches={batches}
          testimonials={testimonials}
        />
      </main>

      <Footer />
    </div>
  );
}
