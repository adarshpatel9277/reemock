export const TOTAL_MOCK_SLOTS = 50;

export function formatSlotCode(slotNumber) {
  return `#${String(Number(slotNumber) || 1).padStart(3, '0')}`;
}

export function getExamPatternPills(exam) {
  const p =
    exam?.pattern_json && typeof exam.pattern_json === 'object'
      ? exam.pattern_json
      : {};
  const pills = [];
  if (p.questions) pills.push(`${p.questions} Qs`);
  if (p.marks) pills.push(`${p.marks} Marks`);
  if (p.duration_minutes) pills.push(`${p.duration_minutes} Min`);
  if (p.negative_label) {
    pills.push(
      p.negative_label === 'No Negative'
        ? 'No Negative'
        : `${p.negative_label} Negative`
    );
  } else if (p.negative_marks !== undefined && p.negative_marks !== null) {
    pills.push(
      Number(p.negative_marks) === 0
        ? 'No Negative'
        : `-${p.negative_marks} Negative`
    );
  }
  if (pills.length === 0 && typeof p.summary === 'string' && p.summary.trim()) {
    pills.push(p.summary.trim());
  }
  return pills;
}

/**
 * Counts questions per mock_tests.id across both `questions.test_id` and `mock_test_questions`.
 */
export async function getQuestionCountsByTestId(db, testIds = null) {
  const countMap = new Map();
  if (Array.isArray(testIds) && testIds.length === 0) {
    return countMap;
  }

  let qDirect = db.from('questions').select('id, test_id').not('test_id', 'is', null);
  let qJunction = db.from('mock_test_questions').select('question_id, test_id');

  if (Array.isArray(testIds) && testIds.length > 0 && testIds.length <= 200) {
    qDirect = qDirect.in('test_id', testIds);
    qJunction = qJunction.in('test_id', testIds);
  } else {
    qDirect = qDirect.limit(10000);
    qJunction = qJunction.limit(10000);
  }

  const [directRes, junctionRes] = await Promise.allSettled([qDirect, qJunction]);

  const seenPerTest = new Map();
  const track = (testId, qId) => {
    if (!testId || !qId) return;
    if (!seenPerTest.has(testId)) seenPerTest.set(testId, new Set());
    seenPerTest.get(testId).add(qId);
  };

  if (directRes.status === 'fulfilled' && !directRes.value?.error) {
    (directRes.value.data ?? []).forEach((row) => track(row.test_id, row.id));
  }
  if (junctionRes.status === 'fulfilled' && !junctionRes.value?.error) {
    (junctionRes.value.data ?? []).forEach((row) =>
      track(row.test_id, row.question_id)
    );
  }

  seenPerTest.forEach((set, testId) => {
    countMap.set(testId, set.size);
  });
  return countMap;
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
    ...m,
    questionCount: questionCountMap.get(m.id) ?? 0,
  });

  // 1. Place explicit slot_number tests first
  (mocks ?? []).forEach((m) => {
    if (!m.exam_id || m.university_subject_id) return;
    const slotNum = Number(m.slot_number);
    if (slotNum >= 1 && slotNum <= TOTAL_MOCK_SLOTS) {
      const bucketKey = m.exam_subject_id || 'full';
      ensureBucket(m.exam_id, bucketKey)[slotNum] = withCount(m);
    }
  });

  // 2. Map legacy published tests without slot_number into open slots if they have questions
  (mocks ?? []).forEach((m) => {
    if (!m.exam_id || m.university_subject_id || m.slot_number) return;
    const qCount = questionCountMap.get(m.id) ?? 0;
    if (qCount === 0) return;

    let bucketKey = 'full';
    if (m.exam_subject_id) {
      bucketKey = m.exam_subject_id;
    } else if (m.test_type === 'sectional') {
      const subjects = subjectsByExam.get(m.exam_id) || [];
      const hay = `${m.subject_name || ''} ${m.title || ''}`.toLowerCase();
      const matched = subjects.find((s) =>
        hay.includes(String(s.name || '').toLowerCase())
      );
      bucketKey = matched ? matched.id : 'full';
    }

    const bucket = ensureBucket(m.exam_id, bucketKey);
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
        ...m,
        questionCount: questionCountMap.get(m.id) ?? 0,
      };
    }
  });
  return index;
}
