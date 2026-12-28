import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { withTimeout } from '@/lib/async';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from '@/lib/siteSettingsDefaults';

export const ALL_CACHE_TAGS = [
  'site-settings',
  'pass-plans',
  'catalog',
  'mock-tests',
  'live-tests',
  'leaderboard',
  'testimonials',
];

const SITE_SETTINGS_COLUMNS =
  'id, site_name, tagline, logo_url, support_email, footer_text, hero_badge, hero_title, hero_subtitle, hero_cta_text, hero_cta_link, announcement_enabled, announcement_text, announcement_link, primary_color, accent_color, tint_color, social_links, feature_flags, cbt_settings, updated_at';

const PASS_PLAN_COLUMNS =
  'id, pass_key, pass_group, title, description, target_slug, price_inr, validity_days, is_active, sort_order';

const MOCK_LIST_COLUMNS =
  'id, exam_id, exam_subject_id, batch_id, university_subject_id, slot_number, title, test_type, subject_name, topic_name, year, shift, duration_minutes, positive_marks, negative_marks, is_free, is_published, is_live, is_daily_quiz, live_starts_at, live_ends_at, created_at';

const POPULAR_TEST_COLUMNS =
  'id, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, exams(name, slug, exam_categories(slug))';

const PYQ_SELECT_FULL =
  'id, exam_id, batch_id, university_subject_id, subject_name, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(id, name, slug, exam_categories(slug)), university_subjects(id, name, slug, university_semesters(semester_number, university_courses(id, name, short_code, slug))), mock_test_questions(count)';

const PYQ_SELECT_PLAIN =
  'id, exam_id, batch_id, university_subject_id, subject_name, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(id, name, slug, exam_categories(slug))';

const THEORY_QUESTION_COLUMNS =
  'id, university_subject_id, unit_name, question_type, question_en, question_hi, model_answer_en, model_answer_hi, is_expected, sort_order';

const CURRENT_AFFAIRS_COLUMNS =
  'id, title, category, period_type, published_date, event_date, source_url, summary, linked_mock_id, is_published, created_at';

const POPULAR_TYPE_RANK = {
  full_mock: 0,
  sectional: 1,
  topic: 2,
  pyq_mock: 3,
};

function getPublicDbOrThrow() {
  const db = createPublicClient();
  if (!db) {
    throw new Error('Public Supabase client not configured.');
  }
  return db;
}

// Wrap unstable_cache with React cache() so duplicate calls in one render never hit Data Cache twice,
// and catch errors outside unstable_cache so transient failures are never cached for 24h.
function makeCachedGetter(fn, keyParts, options, fallback) {
  const crossRequest = unstable_cache(fn, keyParts, options);
  return cache(async (...args) => {
    try {
      return await crossRequest(...args);
    } catch {
      return typeof fallback === 'function' ? fallback(...args) : fallback;
    }
  });
}

function normalizeIdList(ids) {
  if (!Array.isArray(ids)) return [];
  return Array.from(
    new Set(ids.map((v) => String(v || '').trim()).filter(Boolean))
  ).sort();
}

export const getSiteSettings = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('site_settings')
        .select(SITE_SETTINGS_COLUMNS)
        .eq('id', 'global')
        .maybeSingle(),
      5000,
      { data: null, error: { message: 'Timed out loading site_settings' } }
    );
    if (res?.error) throw new Error(res.error.message || 'site_settings error');
    if (!res?.data) return DEFAULT_SITE_SETTINGS;
    return normalizeSiteSettings(res.data);
  },
  ['site-settings-global'],
  { revalidate: 86400, tags: ['site-settings'] },
  DEFAULT_SITE_SETTINGS
);

export const getPassPlans = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('pass_plans')
        .select(PASS_PLAN_COLUMNS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      5000,
      { data: null, error: { message: 'Timed out loading pass_plans' } }
    );
    if (res?.error) throw new Error(res.error.message || 'pass_plans error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['pass-plans-active'],
  { revalidate: 86400, tags: ['pass-plans'] },
  []
);

export const getExamCategories = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('exam_categories')
        .select('id, name, slug, display_order')
        .order('display_order', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading exam_categories' } }
    );
    if (res?.error) throw new Error(res.error.message || 'exam_categories error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['exam-categories'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export const getExams = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('exams')
        .select(
          'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json'
        )
        .eq('is_active', true)
        .order('name', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading exams' } }
    );
    if (res?.error) throw new Error(res.error.message || 'exams error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['exams-active'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export const getExamSubjects = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('exam_subjects')
        .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
        .order('sort_order', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading exam_subjects' } }
    );
    if (res?.error) throw new Error(res.error.message || 'exam_subjects error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['exam-subjects'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export const getUniversityCourses = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('university_courses')
        .select(
          'id, name, slug, short_code, duration_years, total_semesters, sort_order, is_active'
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading university_courses' } }
    );
    if (res?.error) throw new Error(res.error.message || 'university_courses error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['university-courses'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export const getUniversitySemesters = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('university_semesters')
        .select('id, course_id, semester_number, exam_mode, title')
        .order('semester_number', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading university_semesters' } }
    );
    if (res?.error) {
      throw new Error(res.error.message || 'university_semesters error');
    }
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['university-semesters'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export const getUniversitySubjects = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('university_subjects')
        .select('id, semester_id, name, slug, sort_order')
        .order('sort_order', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading university_subjects' } }
    );
    if (res?.error) {
      throw new Error(res.error.message || 'university_subjects error');
    }
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['university-subjects'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

const fetchTheoryBySubjectIdsCached = makeCachedGetter(
  async (sortedIdsKey) => {
    const ids = sortedIdsKey ? sortedIdsKey.split(',').filter(Boolean) : [];
    if (ids.length === 0) return [];
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('university_theory_questions')
        .select(THEORY_QUESTION_COLUMNS)
        .in('university_subject_id', ids)
        .order('sort_order', { ascending: true }),
      6000,
      { data: null, error: { message: 'Timed out loading theory questions' } }
    );
    if (res?.error) {
      throw new Error(res.error.message || 'university_theory_questions error');
    }
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['university-theory-by-subjects'],
  { revalidate: 86400, tags: ['catalog'] },
  []
);

export async function getUniversityTheoryQuestionsBySubjectIds(subjectIds = []) {
  const clean = normalizeIdList(subjectIds);
  if (clean.length === 0) return [];
  return fetchTheoryBySubjectIdsCached(clean.join(','));
}

export const getTestimonials = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('testimonials')
        .select('id, student_name, exam_cleared, rank_or_score, message')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(6),
      5000,
      { data: null, error: { message: 'Timed out loading testimonials' } }
    );
    if (res?.error) throw new Error(res.error.message || 'testimonials error');
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['testimonials-featured'],
  { revalidate: 86400, tags: ['testimonials'] },
  []
);

export const getLiveTests = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const selectBase =
      'id, title, duration_minutes, is_free, is_live, live_starts_at, live_ends_at, exams(name, slug)';

    const withCounts = await withTimeout(
      db
        .from('mock_tests')
        .select(`${selectBase}, questions(count)`)
        .eq('is_published', true)
        .eq('is_live', true)
        .order('live_starts_at', { ascending: true })
        .limit(20),
      6000,
      { data: null, error: { message: 'Timed out loading live tests' } }
    );

    if (!withCounts?.error && Array.isArray(withCounts?.data)) {
      return withCounts.data;
    }

    const plain = await withTimeout(
      db
        .from('mock_tests')
        .select(selectBase)
        .eq('is_published', true)
        .eq('is_live', true)
        .order('live_starts_at', { ascending: true })
        .limit(20),
      6000,
      { data: null, error: { message: 'Timed out loading live tests' } }
    );
    if (plain?.error) throw new Error(plain.error.message || 'live_tests error');
    return Array.isArray(plain?.data) ? plain.data : [];
  },
  ['live-tests-published'],
  { revalidate: 600, tags: ['live-tests'] },
  []
);

export const getGlobalLeaderboard = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db.rpc('get_global_leaderboard'),
      8000,
      { data: null, error: { message: 'Timed out loading leaderboard' } }
    );
    if (res?.error) {
      throw new Error(res.error.message || 'get_global_leaderboard error');
    }
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['global-leaderboard'],
  { revalidate: 900, tags: ['leaderboard'] },
  []
);

export const getCachedCurrentAffairs = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('current_affairs')
        .select(CURRENT_AFFAIRS_COLUMNS)
        .eq('is_published', true)
        .order('published_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100),
      6000,
      { data: null, error: { message: 'Timed out loading current_affairs' } }
    );
    if (res?.error) {
      throw new Error(res.error.message || 'current_affairs error');
    }
    return Array.isArray(res?.data) ? res.data : [];
  },
  ['current-affairs-published'],
  { revalidate: 3600, tags: ['catalog'] },
  []
);

const fetchMockTestsFilteredCached = makeCachedGetter(
  async (filterKeyJson) => {
    const filters = JSON.parse(filterKeyJson);
    const db = getPublicDbOrThrow();

    const safeLimit = Math.min(250, Math.max(1, Number(filters.limit) || 100));
    const safeOffset = Math.max(0, Number(filters.offset) || 0);
    const baseSelect = filters.includeExamMeta
      ? `${MOCK_LIST_COLUMNS}, exams(id, name, slug, category_id, exam_categories(id, name, slug))`
      : MOCK_LIST_COLUMNS;
    const selectWithCounts = filters.includeQuestionCount
      ? `${baseSelect}, mock_test_questions(count)`
      : baseSelect;

    const build = (selectClause) => {
      let q = db
        .from('mock_tests')
        .select(selectClause)
        .eq('is_published', true);

      if (filters.examId) {
        q = q.eq('exam_id', filters.examId);
      } else if (Array.isArray(filters.examIds) && filters.examIds.length > 0) {
        q = q.in('exam_id', filters.examIds);
      }

      if (filters.subjectName) {
        q = q.eq('subject_name', filters.subjectName);
      }

      if (filters.universitySubjectId) {
        q = q.eq('university_subject_id', filters.universitySubjectId);
      } else if (
        Array.isArray(filters.universitySubjectIds) &&
        filters.universitySubjectIds.length > 0
      ) {
        q = q.in('university_subject_id', filters.universitySubjectIds);
      } else if (filters.isUniversity === true) {
        q = q.not('university_subject_id', 'is', null);
      } else if (filters.isUniversity === false) {
        q = q.is('university_subject_id', null);
      }

      if (filters.testType) {
        q = q.eq('test_type', filters.testType);
      }
      if (filters.isLive === true) {
        q = q.eq('is_live', true);
      }
      if (filters.isDailyQuiz === true) {
        q = q.eq('is_daily_quiz', true);
      }

      return q
        .order('created_at', { ascending: false })
        .range(safeOffset, safeOffset + safeLimit - 1);
    };

    const first = await withTimeout(build(selectWithCounts), 8000, {
      data: null,
      error: { message: 'Timed out loading mock_tests' },
    });

    if (!first?.error && Array.isArray(first?.data)) {
      return first.data;
    }

    if (filters.includeQuestionCount) {
      const plain = await withTimeout(build(baseSelect), 8000, {
        data: null,
        error: { message: 'Timed out loading mock_tests' },
      });
      if (plain?.error) {
        throw new Error(plain.error.message || 'mock_tests error');
      }
      return Array.isArray(plain?.data) ? plain.data : [];
    }

    throw new Error(first?.error?.message || 'mock_tests error');
  },
  ['mock-tests-filtered-v1'],
  { revalidate: 86400, tags: ['mock-tests'] },
  []
);

export async function getCachedMockTestsByFilter({
  examId = null,
  examIds = null,
  categoryId = null,
  subjectName = null,
  universitySubjectId = null,
  universitySubjectIds = null,
  isUniversity = null,
  testType = null,
  isLive = null,
  isDailyQuiz = null,
  includeQuestionCount = false,
  includeExamMeta = false,
  limit = 100,
  offset = 0,
} = {}) {
  let resolvedExamIds = normalizeIdList(examIds);

  if (!examId && categoryId) {
    const exams = await getExams();
    resolvedExamIds = normalizeIdList(
      exams.filter((e) => e.category_id === categoryId).map((e) => e.id)
    );
    if (resolvedExamIds.length === 0) return [];
  }

  const normalized = {
    examId: examId ? String(examId).trim() : null,
    examIds: resolvedExamIds.length > 0 ? resolvedExamIds : null,
    subjectName: subjectName ? String(subjectName).trim() : null,
    universitySubjectId: universitySubjectId
      ? String(universitySubjectId).trim()
      : null,
    universitySubjectIds: normalizeIdList(universitySubjectIds),
    isUniversity: typeof isUniversity === 'boolean' ? isUniversity : null,
    testType: testType ? String(testType).trim() : null,
    isLive: isLive === true ? true : null,
    isDailyQuiz: isDailyQuiz === true ? true : null,
    includeQuestionCount: Boolean(includeQuestionCount),
    includeExamMeta: Boolean(includeExamMeta),
    limit: Math.min(250, Math.max(1, Number(limit) || 100)),
    offset: Math.max(0, Number(offset) || 0),
  };

  return fetchMockTestsFilteredCached(JSON.stringify(normalized));
}

const fetchExamMockCountsCached = makeCachedGetter(
  async (sortedExamIdsKey) => {
    const examIds = sortedExamIdsKey
      ? sortedExamIdsKey.split(',').filter(Boolean)
      : [];
    if (examIds.length === 0) return {};

    const db = getPublicDbOrThrow();
    const res = await withTimeout(
      db
        .from('mock_tests')
        .select('exam_id')
        .eq('is_published', true)
        .is('university_subject_id', null)
        .in('exam_id', examIds)
        .limit(1000),
      6000,
      { data: null, error: { message: 'Timed out loading mock counts' } }
    );
    if (res?.error) throw new Error(res.error.message || 'mock counts error');

    const counts = {};
    for (const row of res?.data ?? []) {
      if (!row?.exam_id) continue;
      counts[row.exam_id] = (counts[row.exam_id] || 0) + 1;
    }
    return counts;
  },
  ['mock-counts-by-exam-ids'],
  { revalidate: 86400, tags: ['mock-tests'] },
  {}
);

export async function getCachedExamMockCounts(examIds = []) {
  const clean = normalizeIdList(examIds);
  if (clean.length === 0) return {};
  return fetchExamMockCountsCached(clean.join(','));
}

function getPopularSubjectKey(test) {
  const raw = String(test?.subject_name || '').trim().toLowerCase();
  if (raw && raw !== 'general' && raw !== 'mixed practice') return raw;
  const title = String(test?.title || '');
  const afterDash = title.includes('—') ? title.split('—').slice(1).join(' ') : title;
  const cleaned = afterDash
    .replace(
      /\b(full|sectional|topic|mock|test|paper|pyq|free|mini|tier[- ]?\d+|cbt[- ]?\d+|\d+\s*qs)\b/gi,
      ''
    )
    .replace(/#\d+/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();
  return cleaned || String(test?.test_type || test?.id || '').toLowerCase();
}

function getPopularCategoryKey(test) {
  return String(
    test?.exams?.exam_categories?.slug || test?.exams?.slug || ''
  ).toLowerCase();
}

function pickDiversePopularMocks(candidates = [], attemptCounts = {}, limit = 4) {
  const enriched = candidates
    .filter((t) => t?.id)
    .map((t) => ({
      ...t,
      attemptCount: Number(attemptCounts[t.id] || 0),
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

  for (const t of enriched) {
    if (picked.length >= limit) break;
    const subj = getPopularSubjectKey(t);
    const cat = getPopularCategoryKey(t);
    if (usedSubjects.has(subj)) continue;
    if (cat && usedCategories.has(cat)) continue;
    picked.push(t);
    usedIds.add(t.id);
    usedSubjects.add(subj);
    if (cat) usedCategories.add(cat);
  }

  for (const t of enriched) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    const subj = getPopularSubjectKey(t);
    if (usedSubjects.has(subj)) continue;
    picked.push(t);
    usedIds.add(t.id);
    usedSubjects.add(subj);
  }

  for (const t of enriched) {
    if (picked.length >= limit) break;
    if (usedIds.has(t.id)) continue;
    picked.push(t);
    usedIds.add(t.id);
  }

  return picked;
}

// Single bounded sample (<= 500 recent rows, cached 1h) replaces the old 10-page 1000-row loop.
export const getCachedPopularMocks = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();

    const attemptRes = await withTimeout(
      db
        .from('test_attempts')
        .select('test_id')
        .order('submitted_at', { ascending: false })
        .limit(500),
      5000,
      { data: [], error: null }
    );

    const attemptCounts = {};
    if (!attemptRes?.error && Array.isArray(attemptRes?.data)) {
      for (const row of attemptRes.data) {
        if (!row?.test_id) continue;
        attemptCounts[row.test_id] = (attemptCounts[row.test_id] || 0) + 1;
      }
    }

    const topIds = Object.entries(attemptCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 24)
      .map(([id]) => id);

    const selectWithCounts = `${POPULAR_TEST_COLUMNS}, mock_test_questions(count)`;
    const [attemptedRes, fallbackRes] = await Promise.all([
      topIds.length > 0
        ? withTimeout(
            db
              .from('mock_tests')
              .select(selectWithCounts)
              .eq('is_published', true)
              .in('id', topIds),
            6000,
            { data: [], error: null }
          )
        : Promise.resolve({ data: [], error: null }),
      withTimeout(
        db
          .from('mock_tests')
          .select(selectWithCounts)
          .eq('is_published', true)
          .is('university_subject_id', null)
          .order('test_type', { ascending: true })
          .order('is_free', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(36),
        6000,
        { data: null, error: { message: 'Timed out loading popular mocks' } }
      ),
    ]);

    let combined = [
      ...(!attemptedRes?.error && Array.isArray(attemptedRes?.data)
        ? attemptedRes.data
        : []),
      ...(!fallbackRes?.error && Array.isArray(fallbackRes?.data)
        ? fallbackRes.data
        : []),
    ];

    if (combined.length === 0 && fallbackRes?.error) {
      const plain = await withTimeout(
        db
          .from('mock_tests')
          .select(POPULAR_TEST_COLUMNS)
          .eq('is_published', true)
          .is('university_subject_id', null)
          .order('is_free', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(36),
        6000,
        { data: null, error: { message: 'Timed out loading popular mocks' } }
      );
      if (plain?.error) throw new Error(plain.error.message || 'popular mocks error');
      combined = Array.isArray(plain?.data) ? plain.data : [];
    }

    const byId = new Map();
    for (const row of combined) {
      if (row?.id && !byId.has(row.id)) byId.set(row.id, row);
    }

    return pickDiversePopularMocks(
      Array.from(byId.values()),
      attemptCounts,
      4
    );
  },
  ['popular-mocks-v1'],
  { revalidate: 3600, tags: ['mock-tests'] },
  []
);

export const getCachedPyqMocks = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();

    const richRes = await withTimeout(
      db
        .from('mock_tests')
        .select(PYQ_SELECT_FULL)
        .eq('is_published', true)
        .or('test_type.eq.pyq_mock,year.not.is.null')
        .order('year', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(200),
      8000,
      { data: null, error: { message: 'Timed out loading PYQs' } }
    );

    if (!richRes?.error && Array.isArray(richRes?.data)) {
      return richRes.data;
    }

    const plainRes = await withTimeout(
      db
        .from('mock_tests')
        .select(PYQ_SELECT_PLAIN)
        .eq('is_published', true)
        .or('test_type.eq.pyq_mock,year.not.is.null')
        .order('year', { ascending: false, nullsFirst: false })
        .limit(200),
      8000,
      { data: null, error: { message: 'Timed out loading PYQs' } }
    );
    if (plainRes?.error) throw new Error(plainRes.error.message || 'pyq error');
    return Array.isArray(plainRes?.data) ? plainRes.data : [];
  },
  ['pyq-mocks-v1'],
  { revalidate: 86400, tags: ['mock-tests'] },
  []
);

// Aggregates only section/chapter names & counts (NO question bodies, options, answers, or IDs).
export const getCachedBankSummary = makeCachedGetter(
  async () => {
    const db = getPublicDbOrThrow();
    const [qRes, mapRes] = await Promise.all([
      withTimeout(
        db
          .from('questions')
          .select('id, section_name, chapter_name')
          .limit(5000),
        8000,
        { data: null, error: { message: 'Timed out loading bank summary' } }
      ),
      withTimeout(
        db
          .from('question_exam_map')
          .select('question_id, exam_id')
          .limit(10000),
        8000,
        { data: [], error: null }
      ),
    ]);

    if (qRes?.error) throw new Error(qRes.error.message || 'bank summary error');

    const examIdsByQ = new Map();
    let totalMappings = 0;
    if (!mapRes?.error && Array.isArray(mapRes?.data)) {
      for (const row of mapRes.data) {
        if (!row?.question_id || !row?.exam_id) continue;
        if (!examIdsByQ.has(row.question_id)) examIdsByQ.set(row.question_id, []);
        examIdsByQ.get(row.question_id).push(row.exam_id);
        totalMappings += 1;
      }
    }

    const sectionCountsMap = new Map();
    const topicCountsMap = new Map();

    for (const q of qRes?.data ?? []) {
      const sec = q.section_name || 'General';
      sectionCountsMap.set(sec, (sectionCountsMap.get(sec) || 0) + 1);

      const ch = q.chapter_name;
      if (ch) {
        const key = `${sec}::${ch}`;
        if (!topicCountsMap.has(key)) {
          topicCountsMap.set(key, {
            subject: sec,
            topic: ch,
            count: 0,
            examCounts: {},
          });
        }
        const entry = topicCountsMap.get(key);
        entry.count += 1;
        const mappedExams = examIdsByQ.get(q.id);
        if (mappedExams) {
          for (const exId of mappedExams) {
            entry.examCounts[exId] = (entry.examCounts[exId] || 0) + 1;
          }
        }
      }
    }

    return {
      sectionCounts: Array.from(sectionCountsMap.entries()).sort(
        (a, b) => b[1] - a[1]
      ),
      topicCounts: Array.from(topicCountsMap.values()).sort(
        (a, b) => b.count - a.count
      ),
      totalMappings,
    };
  },
  ['question-bank-summary-v1'],
  { revalidate: 86400, tags: ['catalog', 'mock-tests'] },
  { sectionCounts: [], topicCounts: [], totalMappings: 0 }
);

export const getCachedSitemapData = makeCachedGetter(
  async () => {
    const [categories, exams, courses] = await Promise.all([
      getExamCategories(),
      getExams(),
      getUniversityCourses(),
    ]);
    const categorySlugById = new Map(categories.map((c) => [c.id, c.slug]));
    return {
      categories: categories.map((c) => ({ slug: c.slug })),
      exams: exams.map((e) => ({
        slug: e.slug,
        categorySlug: categorySlugById.get(e.category_id) || null,
      })),
      courses: courses.map((c) => ({ slug: c.slug })),
    };
  },
  ['sitemap-catalog-v1'],
  { revalidate: 86400, tags: ['catalog'] },
  { categories: [], exams: [], courses: [] }
);
