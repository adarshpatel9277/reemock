import {
  getCompetitiveMockSortRank,
  pickBestSubjectForMock,
} from '@/lib/subjectMatch';

export const TOTAL_MOCK_SLOTS = 50;

export function formatSlotCode(slotNumber) {
  return `#${String(Number(slotNumber) || 1).padStart(3, '0')}`;
}

export function getExamPatternPills(exam) {
  let p = exam?.pattern_json;
  if (typeof p === 'string') {
    try {
      p = JSON.parse(p);
    } catch {
      return p.trim() ? [p.trim()] : [];
    }
  }
  if (!p || typeof p !== 'object') return [];

  const pills = [];
  if (p.questions) pills.push(`${p.questions} Qs`);
  if (p.marks) pills.push(`${p.marks} Marks`);
  if (p.duration_minutes) pills.push(`${p.duration_minutes} Min`);
  if (p.negative_label) {
    pills.push(
      p.negative_label === 'No Negative'
        ? 'No Neg'
        : `${p.negative_label} Neg`
    );
  } else if (p.negative_marks !== undefined && p.negative_marks !== null) {
    pills.push(
      Number(p.negative_marks) === 0
        ? 'No Neg'
        : `-${p.negative_marks} Neg`
    );
  }
  if (pills.length === 0 && typeof p.summary === 'string' && p.summary.trim()) {
    pills.push(p.summary.trim());
  }
  return pills;
}

/**
 * Extracts question counts from embedded `mock_test_questions(count)` / `questions(count)`
 * on `mock_tests` rows without scanning huge junction tables.
 */
export function buildCountMapFromEmbeddedMocks(mocks = []) {
  const countMap = new Map();
  (mocks ?? []).forEach((m) => {
    if (!m?.id) return;
    const junctionCount = Array.isArray(m.mock_test_questions)
      ? Number(m.mock_test_questions[0]?.count ?? 0)
      : 0;
    const directCount = Array.isArray(m.questions)
      ? Number(m.questions[0]?.count ?? 0)
      : 0;
    countMap.set(m.id, Math.max(junctionCount, directCount));
  });
  return countMap;
}

/**
 * Counts questions per mock_tests.id safely in small chunks via Promise.allSettled.
 */
export async function getQuestionCountsByTestId(db, testIds = null) {
  const countMap = new Map();
  if (!db || (Array.isArray(testIds) && testIds.length === 0)) {
    return countMap;
  }

  try {
    const seenPerTest = new Map();
    const track = (testId, qId) => {
      if (!testId || !qId) return;
      if (!seenPerTest.has(testId)) seenPerTest.set(testId, new Set());
      seenPerTest.get(testId).add(qId);
    };

    if (Array.isArray(testIds) && testIds.length > 0) {
      const chunks = [];
      for (let i = 0; i < testIds.length; i += 40) {
        chunks.push(testIds.slice(i, i + 40));
      }

      const settled = await Promise.allSettled(
        chunks.flatMap((chunk) => [
          db
            .from('mock_test_questions')
            .select('question_id, test_id')
            .in('test_id', chunk),
          db
            .from('questions')
            .select('id, test_id')
            .in('test_id', chunk),
        ])
      );

      settled.forEach((res) => {
        if (res.status === 'fulfilled' && !res.value?.error) {
          (res.value.data ?? []).forEach((row) => {
            track(row.test_id, row.question_id || row.id);
          });
        }
      });
    } else {
      const [directRes, junctionRes] = await Promise.allSettled([
        db.from('questions').select('id, test_id').not('test_id', 'is', null).limit(1000),
        db.from('mock_test_questions').select('question_id, test_id').limit(1000),
      ]);

      if (directRes.status === 'fulfilled' && !directRes.value?.error) {
        (directRes.value.data ?? []).forEach((row) => track(row.test_id, row.id));
      }
      if (junctionRes.status === 'fulfilled' && !junctionRes.value?.error) {
        (junctionRes.value.data ?? []).forEach((row) =>
          track(row.test_id, row.question_id)
        );
      }
    }

    seenPerTest.forEach((set, testId) => {
      countMap.set(testId, set.size);
    });
  } catch {
    return countMap;
  }

  return countMap;
}

function stripEmbeddedCountFields(m) {
  const {
    mock_test_questions: _mtq,
    questions: _qs,
    ...plain
  } = m;
  return plain;
}

/**
 * Organizes competitive mock_tests into `{ [examId]: { full: { [slot]: test }, [subjectId]: { [slot]: test } } }`.
 */
export function buildCompetitiveSlotsIndex(mocks, examSubjects, questionCountMap) {
  const index = {};
  const subjectsByExam = new Map();
  (examSubjects ?? []).forEach((subj) => {
    if (!subjectsByExam.has(subj.exam_id)) subjectsByExam.set(subj.exam_id, []);
    subjectsByExam.get(subj.exam_id).push(subj);
  });

  const ensureBucket = (examId, key) => {
    if (!index[examId]) index[examId] = { full: {} };
    if (!index[examId][key]) index[examId][key] = {};
    return index[examId][key];
  };

  const withCount = (m) => ({
    ...stripEmbeddedCountFields(m),
    questionCount:
      typeof m.questionCount === 'number'
        ? m.questionCount
        : questionCountMap?.get(m.id) ?? 0,
  });

  // 1. Place explicit slot_number tests first (primarily full_mock / admin-assigned slots)
  (mocks ?? []).forEach((m) => {
    if (!m.exam_id || m.university_subject_id) return;
    if (m.exam_subject_id) return; // Subject mocks sorted together in step 2 below
    const slotNum = Number(m.slot_number);
    if (slotNum >= 1 && slotNum <= TOTAL_MOCK_SLOTS) {
      ensureBucket(m.exam_id, 'full')[slotNum] = withCount(m);
    }
  });

  // 2. Collect ALL published competitive subject mocks (existing sectional, topic-wise, and generated sectional)
  const subjectQueues = new Map();
  const pushToQueue = (examId, bucketKey, mock) => {
    const qKey = `${examId}::${bucketKey}`;
    if (!subjectQueues.has(qKey)) subjectQueues.set(qKey, { examId, bucketKey, list: [] });
    subjectQueues.get(qKey).list.push(mock);
  };

  (mocks ?? []).forEach((m) => {
    if (!m.exam_id || m.university_subject_id) return;
    const qCount =
      typeof m.questionCount === 'number'
        ? m.questionCount
        : questionCountMap?.get(m.id) ?? 0;
    if (qCount === 0) return;

    // Skip full_mock / legacy tests already pinned by slot_number
    if (!m.exam_subject_id && m.slot_number) return;

    if (m.test_type === 'sectional' || m.test_type === 'topic' || m.exam_subject_id) {
      const subjects = subjectsByExam.get(m.exam_id) || [];
      const canonicalSubjId = m.canonicalSubject?.matchedExamSubjectId;
      if (canonicalSubjId && subjects.some((s) => s.id === canonicalSubjId)) {
        pushToQueue(m.exam_id, canonicalSubjId, m);
        return;
      }
      const matched = pickBestSubjectForMock(m, subjects);
      if (matched) {
        pushToQueue(m.exam_id, matched.id, m);
        return;
      }
      if (m.exam_subject_id) {
        pushToQueue(m.exam_id, m.exam_subject_id, m);
        return;
      }
      // Unmatched sectional/topic mocks fall back to full-length queue only for sectionals
      if (m.test_type === 'sectional') {
        pushToQueue(m.exam_id, 'full', m);
      }
      return;
    }

    pushToQueue(m.exam_id, 'full', m);
  });

  const extractHashNum = (m) => {
    const match = String(m?.title || '').match(/#\s*0*(\d+)\b/);
    return match ? Number(match[1]) : 9999;
  };

  const compareMocks = (a, b) => {
    const rankDiff = getCompetitiveMockSortRank(a) - getCompetitiveMockSortRank(b);
    if (rankDiff !== 0) return rankDiff;
    const numA = extractHashNum(a);
    const numB = extractHashNum(b);
    if (numA !== numB) return numA - numB;
    const slotA = Number(a.slot_number) || 9999;
    const slotB = Number(b.slot_number) || 9999;
    if (slotA !== slotB) return slotA - slotB;
    return String(a.title || '').localeCompare(String(b.title || ''), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  };

  subjectQueues.forEach(({ examId, bucketKey, list }) => {
    const bucket = ensureBucket(examId, bucketKey);
    const sorted = [...list].sort(compareMocks);

    if (bucketKey === 'full') {
      sorted.forEach((m) => {
        const hashMatch = String(m.title || '').match(/#\s*0*(\d{1,2})\b/);
        const preferred = hashMatch ? Number(hashMatch[1]) : 1;
        if (preferred >= 1 && preferred <= TOTAL_MOCK_SLOTS && !bucket[preferred]) {
          bucket[preferred] = withCount(m);
          return;
        }
        for (let s = 1; s <= TOTAL_MOCK_SLOTS; s += 1) {
          if (!bucket[s]) {
            bucket[s] = withCount(m);
            break;
          }
        }
      });
      return;
    }

    // Subject buckets: existing sectional -> topic-wise -> generated sectional, capped cleanly at #001..#050.
    sorted.slice(0, TOTAL_MOCK_SLOTS).forEach((m, idx) => {
      bucket[idx + 1] = withCount(m);
    });
  });

  return index;
}

/**
 * Organizes university MCQ mock_tests into `{ [universitySubjectId]: { [slot]: test } }`.
 */
export function buildUniversitySlotsIndex(mocks, questionCountMap) {
  const index = {};
  (mocks ?? []).forEach((m) => {
    if (!m.university_subject_id) return;
    const slotNum = Number(m.slot_number);
    if (slotNum >= 1 && slotNum <= TOTAL_MOCK_SLOTS) {
      if (!index[m.university_subject_id]) index[m.university_subject_id] = {};
      index[m.university_subject_id][slotNum] = {
        ...stripEmbeddedCountFields(m),
        questionCount:
          typeof m.questionCount === 'number'
            ? m.questionCount
            : questionCountMap?.get(m.id) ?? 0,
      };
    }
  });
  return index;
}
