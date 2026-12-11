/**
 * Core #17 Multi-Exam Question Sharing helpers (`question_exam_map` + fallback support).
 * Guarantees zero duplicate questions while supporting shared mappings across multiple exams.
 */

/**
 * Paginates through all rows of a Supabase table cleanly beyond the 1,000-row PostgREST cap.
 */
export async function fetchAllPaginated(buildPageQuery, pageSize = 1000, maxRows = 20000) {
  const all = [];
  for (let from = 0; from < maxRows; from += pageSize) {
    const res = await buildPageQuery(from, from + pageSize - 1);
    if (res?.error) {
      return { data: all, error: res.error };
    }
    const batch = res?.data ?? [];
    all.push(...batch);
    if (batch.length < pageSize) break;
  }
  return { data: all, error: null };
}

/**
 * Loads `questionId -> Set(examId)` from `question_exam_map` plus legacy `test.exam_id` fallback.
 */
export async function buildQuestionExamLookup(db) {
  const examIdsByQuestion = new Map();
  const questionIdsByExam = new Map();
  let mapTableAvailable = true;

  const addMapping = (questionId, examId) => {
    if (!questionId || !examId) return;
    if (!examIdsByQuestion.has(questionId)) {
      examIdsByQuestion.set(questionId, new Set());
    }
    examIdsByQuestion.get(questionId).add(examId);

    if (!questionIdsByExam.has(examId)) {
      questionIdsByExam.set(examId, new Set());
    }
    questionIdsByExam.get(examId).add(questionId);
  };

  const [mapRes, legacyRes] = await Promise.allSettled([
    fetchAllPaginated((from, to) =>
      db.from('question_exam_map').select('question_id, exam_id').range(from, to)
    ),
    fetchAllPaginated((from, to) =>
      db
        .from('questions')
        .select('id, mock_tests(exam_id)')
        .not('test_id', 'is', null)
        .range(from, to)
    ),
  ]);

  if (mapRes.status === 'fulfilled' && !mapRes.value?.error) {
    (mapRes.value?.data ?? []).forEach((row) => {
      addMapping(row.question_id, row.exam_id);
    });
  } else {
    mapTableAvailable = false;
  }

  if (legacyRes.status === 'fulfilled' && !legacyRes.value?.error) {
    (legacyRes.value?.data ?? []).forEach((row) => {
      const exId = row.mock_tests?.exam_id;
      if (exId) addMapping(row.id, exId);
    });
  }

  return {
    examIdsByQuestion,
    questionIdsByExam,
    mapTableAvailable,
    totalMappings: Array.from(examIdsByQuestion.values()).reduce(
      (sum, set) => sum + set.size,
      0
    ),
  };
}

/**
 * Replaces `question_exam_map` entries for a single question (no-op if table doesn't exist yet).
 */
export async function syncQuestionExamMappings(db, questionId, examIds = []) {
  if (!questionId || !Array.isArray(examIds)) return { error: null };
  const uniqueExamIds = Array.from(
    new Set(examIds.map((id) => String(id || '').trim()).filter(Boolean))
  );

  try {
    const delRes = await db
      .from('question_exam_map')
      .delete()
      .eq('question_id', questionId);
    if (delRes.error) return { error: delRes.error };

    if (uniqueExamIds.length > 0) {
      const rows = uniqueExamIds.map((examId) => ({
        question_id: questionId,
        exam_id: examId,
      }));
      const insRes = await db.from('question_exam_map').insert(rows);
      if (insRes.error) return { error: insRes.error };
    }
    return { error: null };
  } catch (err) {
    return { error: { message: err?.message || 'Mapping sync failed' } };
  }
}

/**
 * Adds exam mappings for a batch of question IDs without deleting existing mappings.
 */
export async function bulkAddQuestionExamMappings(db, questionIds = [], examIds = []) {
  const uniqueQ = Array.from(new Set(questionIds.filter(Boolean)));
  const uniqueEx = Array.from(new Set(examIds.filter(Boolean)));
  if (uniqueQ.length === 0 || uniqueEx.length === 0) return { inserted: 0, error: null };

  const rows = [];
  uniqueQ.forEach((qId) => {
    uniqueEx.forEach((eId) => {
      rows.push({ question_id: qId, exam_id: eId });
    });
  });

  try {
    const chunkSize = 200;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await db
        .from('question_exam_map')
        .upsert(chunk, { onConflict: 'question_id,exam_id', ignoreDuplicates: true });
      if (error) return { inserted: i, error };
    }
    return { inserted: rows.length, error: null };
  } catch (err) {
    return { inserted: 0, error: { message: err?.message || 'Bulk mapping failed' } };
  }
}

/**
 * Fetches ordered questions for a Mock Test, supporting both `mock_test_questions` junction (#12)
 * and legacy `questions.test_id` rows without duplicating records (#17).
 */
export async function fetchQuestionsForTest(db, testId, selectColumns = '*') {
  if (!testId) return [];

  const [directRes, junctionRes] = await Promise.allSettled([
    db
      .from('questions')
      .select(selectColumns)
      .eq('test_id', testId)
      .order('question_order', { ascending: true }),
    db
      .from('mock_test_questions')
      .select(`question_order, questions(${selectColumns})`)
      .eq('test_id', testId)
      .order('question_order', { ascending: true }),
  ]);

  const byId = new Map();

  if (directRes.status === 'fulfilled' && !directRes.value?.error) {
    (directRes.value?.data ?? []).forEach((q) => {
      if (q?.id) byId.set(q.id, q);
    });
  }

  if (junctionRes.status === 'fulfilled' && !junctionRes.value?.error) {
    (junctionRes.value?.data ?? []).forEach((row) => {
      const q = row?.questions;
      if (q?.id) {
        byId.set(q.id, {
          ...q,
          question_order: row.question_order ?? q.question_order ?? 1,
        });
      }
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => Number(a.question_order ?? 0) - Number(b.question_order ?? 0)
  );
}
