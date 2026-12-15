export const RESCUE_INTERVALS = [1, 3, 7, 21];

export function addDaysIso(baseDate, days) {
  const ms = new Date(baseDate).getTime() + Number(days) * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

export function getIntervalLabel(intervalStage) {
  const n = Number(intervalStage || 1);
  if (RESCUE_INTERVALS.includes(n)) return `Day ${n}`;
  return `Day ${Math.max(1, n)}`;
}

export function getNextRescueState({
  consecutiveCorrect = 0,
  intervalStage = 1,
  isCorrect = false,
  now = new Date(),
}) {
  const nowIso = new Date(now).toISOString();
  if (!isCorrect) {
    return {
      consecutive_correct: 0,
      interval_stage: 1,
      is_mastered: false,
      next_review_at: addDaysIso(now, 1),
      last_reviewed_at: nowIso,
    };
  }

  const nextConsecutive = Number(consecutiveCorrect || 0) + 1;
  const idx = RESCUE_INTERVALS.indexOf(Number(intervalStage || 1));
  const nextStage =
    RESCUE_INTERVALS[
      Math.min((idx >= 0 ? idx : 0) + 1, RESCUE_INTERVALS.length - 1)
    ];

  return {
    consecutive_correct: nextConsecutive,
    interval_stage: nextStage,
    is_mastered: nextConsecutive >= 2,
    next_review_at: addDaysIso(now, nextStage),
    last_reviewed_at: nowIso,
  };
}
