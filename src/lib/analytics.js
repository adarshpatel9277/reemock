const IST_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toIstDateKey(dateInput) {
  return IST_FORMATTER.format(new Date(dateInput));
}

export function computeIstPracticeStreak(submittedAtList, now = new Date()) {
  if (!Array.isArray(submittedAtList) || submittedAtList.length === 0) {
    return 0;
  }

  const activeDays = new Set(
    submittedAtList.filter(Boolean).map((ts) => toIstDateKey(ts))
  );

  const todayMs = new Date(now).getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;
  const todayKey = toIstDateKey(todayMs);
  const yesterdayKey = toIstDateKey(todayMs - oneDayMs);

  let offsetDays = null;
  if (activeDays.has(todayKey)) {
    offsetDays = 0;
  } else if (activeDays.has(yesterdayKey)) {
    offsetDays = 1;
  } else {
    return 0;
  }

  let streak = 0;
  while (activeDays.has(toIstDateKey(todayMs - (offsetDays + streak) * oneDayMs))) {
    streak += 1;
  }

  return streak;
}

export function aggregateWeakSections(answerRows) {
  const bySection = new Map();

  (answerRows ?? []).forEach((row) => {
    const q = row?.questions;
    if (!q) return;

    const sectionName = q.section_name || 'General';
    if (!bySection.has(sectionName)) {
      bySection.set(sectionName, {
        sectionName,
        total: 0,
        attempted: 0,
        correct: 0,
        wrong: 0,
      });
    }

    const bucket = bySection.get(sectionName);
    bucket.total += 1;

    if (row.selected_option !== null && row.selected_option !== undefined) {
      bucket.attempted += 1;
      if (Number(row.selected_option) === Number(q.correct_option)) {
        bucket.correct += 1;
      } else {
        bucket.wrong += 1;
      }
    }
  });

  return Array.from(bySection.values())
    .filter((s) => s.attempted > 0)
    .map((s) => ({
      ...s,
      accuracy: Number(((s.correct / s.attempted) * 100).toFixed(1)),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);
}

export function aggregateWeakChapters(answerRows) {
  const byChapter = new Map();

  (answerRows ?? []).forEach((row) => {
    const q = row?.questions;
    if (!q) return;
    const chapter = q.chapter_name || q.topic || '';
    if (!chapter) return;

    if (!byChapter.has(chapter)) {
      byChapter.set(chapter, {
        chapterName: chapter,
        sectionName: q.section_name || 'General',
        attempted: 0,
        correct: 0,
        wrong: 0,
      });
    }

    const bucket = byChapter.get(chapter);
    if (row.selected_option !== null && row.selected_option !== undefined) {
      bucket.attempted += 1;
      if (Number(row.selected_option) === Number(q.correct_option)) {
        bucket.correct += 1;
      } else {
        bucket.wrong += 1;
      }
    }
  });

  return Array.from(byChapter.values())
    .filter((c) => c.attempted > 0)
    .map((c) => ({
      ...c,
      accuracy: Number(((c.correct / c.attempted) * 100).toFixed(1)),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);
}

export function extractLatestMistakes(orderedAttemptsDesc, answerRows) {
  const attemptOrder = new Map();
  const attemptMeta = new Map();
  (orderedAttemptsDesc ?? []).forEach((att, idx) => {
    attemptOrder.set(att.id, idx);
    attemptMeta.set(att.id, att);
  });

  const sortedAnswers = [...(answerRows ?? [])].sort((a, b) => {
    const idxA = attemptOrder.get(a.attempt_id) ?? Number.MAX_SAFE_INTEGER;
    const idxB = attemptOrder.get(b.attempt_id) ?? Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });

  const seenQuestions = new Set();
  const mistakes = [];

  for (const row of sortedAnswers) {
    const q = row?.questions;
    if (!q || !q.id) continue;
    if (row.selected_option === null || row.selected_option === undefined) {
      continue;
    }
    if (seenQuestions.has(q.id)) {
      continue;
    }
    seenQuestions.add(q.id);

    if (Number(row.selected_option) !== Number(q.correct_option)) {
      const att = attemptMeta.get(row.attempt_id);
      mistakes.push({
        questionId: q.id,
        testId: q.test_id || att?.test_id || null,
        testTitle: att?.mock_tests?.title || 'Mock Test',
        sectionName: q.section_name || 'General',
        selectedOption: Number(row.selected_option),
        correctOption: Number(q.correct_option),
        questionEn: q.question_en,
        questionHi: q.question_hi,
        optionsEn: q.options_en,
        optionsHi: q.options_hi,
        explanationEn: q.explanation_en,
        explanationHi: q.explanation_hi,
        imageUrl: q.image_url,
        videoSolutionUrl: q.video_solution_url || null,
      });
    }
  }

  return mistakes;
}

export function computeGamificationStats(submittedAttempts, streakDays = 0) {
  const attempts = Array.isArray(submittedAttempts) ? submittedAttempts : [];
  const totalSubmitted = attempts.length;
  const totalCorrect = attempts.reduce(
    (sum, a) => sum + Number(a.correct_count || 0),
    0
  );
  const bestAccuracy = attempts.reduce(
    (max, a) => Math.max(max, Number(a.accuracy || 0)),
    0
  );

  const totalXp = totalCorrect * 10 + totalSubmitted * 25;

  const badges = [
    {
      id: 'first_mock',
      label: 'First Mock',
      description: 'Submitted your 1st mock test',
      unlocked: totalSubmitted >= 1,
    },
    {
      id: 'high_accuracy',
      label: '80%+ Accuracy',
      description: 'Scored 80%+ accuracy in a test',
      unlocked: bestAccuracy >= 80,
    },
    {
      id: 'three_day_streak',
      label: '3-Day Streak',
      description: 'Practiced 3 consecutive IST days',
      unlocked: streakDays >= 3,
    },
    {
      id: 'five_mocks',
      label: '5+ Mocks Completed',
      description: 'Completed 5 or more mock tests',
      unlocked: totalSubmitted >= 5,
    },
  ];

  return {
    totalXp,
    totalSubmitted,
    totalCorrect,
    bestAccuracy,
    badges,
  };
}

export function computeCutoffReadiness(
  score,
  totalQuestions,
  positiveMarks,
  cutoffMarks
) {
  const maxScore = Math.max(
    1,
    Number(totalQuestions || 0) * Number(positiveMarks || 1)
  );
  const hasExplicitCutoff =
    cutoffMarks !== null &&
    cutoffMarks !== undefined &&
    Number(cutoffMarks) > 0;
  const cutoffTarget = hasExplicitCutoff
    ? Number(cutoffMarks)
    : Number((maxScore * 0.65).toFixed(2));
  const currentScore = Number(score || 0);

  let status = 'Needs Work (Below Cutoff)';
  let tier = 'needs_work';
  if (currentScore >= cutoffTarget) {
    status = 'Safe Zone (Above Cutoff)';
    tier = 'safe';
  } else if (currentScore >= cutoffTarget * 0.9) {
    status = 'Borderline (Within 10% of Cutoff)';
    tier = 'borderline';
  }

  return {
    maxScore: Number(maxScore.toFixed(2)),
    cutoffTarget: Number(cutoffTarget.toFixed(2)),
    isDefaultBenchmark: !hasExplicitCutoff,
    status,
    tier,
    progressPct: Math.min(
      100,
      Math.max(0, Number(((currentScore / maxScore) * 100).toFixed(1)))
    ),
    cutoffPct: Math.min(
      100,
      Math.max(0, Number(((cutoffTarget / maxScore) * 100).toFixed(1)))
    ),
  };
}


