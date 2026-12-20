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
  'id, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, exams(name, slug, exam_categories(slug))';

const POPULAR_TYPE_RANK = {
  full_mock: 0,
  sectional: 1,
  topic: 2,
  pyq_mock: 3,
};

function getSubjectKey(test) {
  const raw = String(test?.subject_name || '').trim().toLowerCase();
  if (raw && raw !== 'general' && raw !== 'mixed practice') return raw;
  const title = String(test?.title || '');
  const afterDash = title.includes('—') ? title.split('—').slice(1).join(' ') : title;
  const cleaned = afterDash
    .replace(/\b(full|sectional|topic|mock|test|paper|pyq|free|mini|tier[- ]?\d+|cbt[- ]?\d+|\d+\s*qs)\b/gi, '')
    .replace(/#\d+/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();
  return cleaned || String(test?.test_type || test?.id || '').toLowerCase();
}

function getCategoryKey(test) {
  return String(test?.exams?.exam_categories?.slug || test?.exams?.slug || '').toLowerCase();
}

function pickDiversePopularMocks(candidates = [], attemptCountById = new Map(), limit = 4) {
  const enriched = candidates
    .filter((t) => t?.id)
    .map((t) => ({
      ...t,
      attemptCount: Number(attemptCountById.get(t.id) || 0),
      questionCount: Math.max(
        Array.isArray(t.questions) ? Number(t.questions[0]?.count ?? 0) : 0,
        Array.isArray(t.mock_test_questions)
          ? Number(t.mock_test_questions[0]?.count ?? 0)
          : 0
      ),
    }));

  enriched.sort((a, b) => {
    if (b.attemptCount !== a.attemptCount) return b.attemptCount - a.attemptCount;
    const typeDiff =
      (POPULAR_TYPE_RANK[a.test_type] ?? 4) - (POPULAR_TYPE_RANK[b.test_type] ?? 4);
    if (typeDiff !== 0) return typeDiff;
    if (Boolean(b.is_free) !== Boolean(a.is_free)) return b.is_free ? 1 : -1;
    return String(a.title || '').localeCompare(String(b.title || ''));
  });

  const picked = [];
  const usedIds = new Set();
  const usedSubjects = new Set();
  const usedCategories = new Set();

  // Pass 1: hard cap 1 per subject AND 1 per category
  for (const t of enriched) {
    if (picked.length >= limit) break;
    const subj = getSubjectKey(t);
    const cat = getCategoryKey(t);
    if (usedSubjects.has(subj)) continue;
    if (cat && usedCategories.has(cat)) continue;
    picked.push(t);
    usedIds.add(t.id);
    usedSubjects.add(subj);
    if (cat) usedCategories.add(cat);
  }

  // Pass 2: still enforce hard cap 1 per subject
  for (const t of enriched) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    const subj = getSubjectKey(t);
    if (usedSubjects.has(subj)) continue;
    picked.push(t);
    usedIds.add(t.id);
    usedSubjects.add(subj);
  }

  // Pass 3: only if fewer than 4 unique subjects exist in DB
  for (const t of enriched) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    picked.push(t);
    usedIds.add(t.id);
  }

  return picked;
}

async function fetchAttemptCounts(readClient) {
  const counts = new Map();
  const PAGE_SIZE = 1000;
  for (let page = 0; page < 10; page += 1) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await readClient
      .from('test_attempts')
      .select('test_id')
      .range(from, to);
    if (error || !Array.isArray(data) || data.length === 0) break;
    for (const row of data) {
      if (!row?.test_id) continue;
      counts.set(row.test_id, (counts.get(row.test_id) || 0) + 1);
    }
    if (data.length < PAGE_SIZE) break;
  }
  return counts;
}

async function fetchPopularMocks(readClient) {
  const attemptCountById = await fetchAttemptCounts(readClient);
  const topAttemptedIds = Array.from(attemptCountById.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 60)
    .map(([id]) => id);

  const selectWithCounts = `${POPULAR_TEST_SELECT}, questions(count), mock_test_questions(count)`;

  const [attemptedRes, fallbackRes] = await Promise.all([
    topAttemptedIds.length > 0
      ? readClient
          .from('mock_tests')
          .select(selectWithCounts)
          .eq('is_published', true)
          .in('id', topAttemptedIds)
      : Promise.resolve({ data: [], error: null }),
    readClient
      .from('mock_tests')
      .select(selectWithCounts)
      .eq('is_published', true)
      .is('university_subject_id', null)
      .order('test_type', { ascending: true })
      .order('is_free', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(60),
  ]);

  let combined = [];
  if (!attemptedRes.error && Array.isArray(attemptedRes.data)) {
    combined.push(...attemptedRes.data);
  }
  if (!fallbackRes.error && Array.isArray(fallbackRes.data)) {
    combined.push(...fallbackRes.data);
  }

  // Fallback without embedded relationship counts if Supabase schema omits one relation
  if (combined.length === 0 && (attemptedRes.error || fallbackRes.error)) {
    const [aPlain, fPlain] = await Promise.all([
      topAttemptedIds.length > 0
        ? readClient
            .from('mock_tests')
            .select(POPULAR_TEST_SELECT)
            .eq('is_published', true)
            .in('id', topAttemptedIds)
        : Promise.resolve({ data: [] }),
      readClient
        .from('mock_tests')
        .select(POPULAR_TEST_SELECT)
        .eq('is_published', true)
        .is('university_subject_id', null)
        .order('test_type', { ascending: true })
        .order('is_free', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(60),
    ]);
    combined = [...(aPlain.data ?? []), ...(fPlain.data ?? [])];
  }

  const byId = new Map();
  for (const row of combined) {
    if (row?.id && !byId.has(row.id)) byId.set(row.id, row);
  }

  return pickDiversePopularMocks(Array.from(byId.values()), attemptCountById, 4);
}

export default async function HomePage() {
  let categories = [];
  let universityCourses = [];
  let popularTests = [];
  let liveTests = [];
  let passPlans = [];
  let testimonials = [];

  try {
    const supabase = await createClient();
    const fallback = hasServiceRoleKey() ? createAdminClient() : null;
    const readDb = fallback ?? supabase;

    const [catRes, uniRes, popularData, liveRes, planRes, testimonialRes] =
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
        fetchPopularMocks(readDb),
        supabase
          .from('mock_tests')
          .select(
            'id, title, duration_minutes, live_starts_at, live_ends_at, exams(name)'
          )
          .eq('is_live', true)
          .eq('is_published', true)
          .order('live_starts_at', { ascending: true })
          .limit(3),
        readDb
          .from('pass_plans')
          .select(
            'id, pass_key, pass_group, title, description, price_inr, validity_days, sort_order'
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('testimonials')
          .select('id, student_name, exam_cleared, rank_or_score, message')
          .eq('is_featured', true)
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

    categories = catRes.data ?? [];
    universityCourses = uniRes.data ?? [];
    popularTests = popularData ?? [];
    liveTests = liveRes.data ?? [];
    passPlans = planRes.data ?? [];
    testimonials = testimonialRes.data ?? [];

    if (
      fallback &&
      (catRes.error ||
        uniRes.error ||
        liveRes.error ||
        planRes.error ||
        testimonialRes.error)
    ) {
      const [c2, u2, l2, p2, ts2] = await Promise.all([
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
        planRes.error
          ? supabase
              .from('pass_plans')
              .select(
                'id, pass_key, pass_group, title, description, price_inr, validity_days, sort_order'
              )
              .eq('is_active', true)
              .order('sort_order', { ascending: true })
          : Promise.resolve(planRes),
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
      liveTests = l2.data ?? [];
      passPlans = p2.data ?? [];
      testimonials = ts2.data ?? [];
    }
  } catch {
    categories = [];
    popularTests = [];
    liveTests = [];
    passPlans = [];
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
          passPlans={passPlans}
          testimonials={testimonials}
        />
      </main>

      <Footer />
    </div>
  );
}
