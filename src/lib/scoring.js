export function roundMarks(val) {
  return Number(Number(val).toFixed(2));
}

/**
 * Pure server-authoritative scoring engine shared by /api/test/submit and scripts/verify-scoring.mjs.
 */
export function scoreTestSubmission({
  questions = [],
  answers = [],
  positiveMarks = 1,
  negativeMarks = 0,
}) {
  const safePositive = Number.isFinite(Number(positiveMarks))
    ? Number(positiveMarks)
    : 1;
  const safeNegative = Number.isFinite(Number(negativeMarks))
    ? Math.max(0, Number(negativeMarks))
    : 0;

  const answerByQuestionId = new Map();
  if (Array.isArray(answers)) {
    for (const ans of answers) {
      if (ans?.question_id) {
        answerByQuestionId.set(String(ans.question_id), ans);
      }
    }
  }

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let cancelledCount = 0;
  const wrongQuestionIds = [];
  const answerRows = [];

  for (const q of questions) {
    const qId = String(q.id);
    const submitted = answerByQuestionId.get(qId);
    const rawSelected = submitted?.selected_option;

    const maxOptions = Math.max(
      4,
      Array.isArray(q.options_en) ? q.options_en.length : 0,
      Array.isArray(q.options_hi) ? q.options_hi.length : 0
    );

    let selected = null;
    if (
      rawSelected !== null &&
      rawSelected !== undefined &&
      rawSelected !== ''
    ) {
      const parsed = Number(rawSelected);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed >= maxOptions) {
        return { invalidOption: true, questionId: qId };
      }
      selected = parsed;
    }

    const rawCorrect = q.correct_option;
    const isCancelled =
      Boolean(q.is_cancelled) ||
      rawCorrect === null ||
      rawCorrect === undefined ||
      rawCorrect === '' ||
      Number.isNaN(Number(rawCorrect));

    if (isCancelled) {
      cancelledCount += 1;
      unattemptedCount += 1;
    } else if (selected === null) {
      unattemptedCount += 1;
    } else if (selected === Number(rawCorrect)) {
      correctCount += 1;
    } else {
      wrongCount += 1;
      wrongQuestionIds.push(q.id);
    }

    const rawTime = Number(submitted?.time_spent_seconds ?? 0);
    const timeSpentSeconds = Number.isFinite(rawTime)
      ? Math.max(0, Math.floor(rawTime))
      : 0;

    answerRows.push({
      question_id: q.id,
      selected_option: selected,
      is_marked_for_review: Boolean(submitted?.is_marked_for_review),
      time_spent_seconds: timeSpentSeconds,
    });
  }

  const score = roundMarks(
    correctCount * safePositive - wrongCount * safeNegative
  );
  const attemptedTotal = correctCount + wrongCount;
  const accuracy =
    attemptedTotal > 0 ? roundMarks((correctCount / attemptedTotal) * 100) : 0;

  return {
    invalidOption: false,
    score,
    accuracy,
    correctCount,
    wrongCount,
    unattemptedCount,
    cancelledCount,
    wrongQuestionIds,
    answerRows,
  };
}
