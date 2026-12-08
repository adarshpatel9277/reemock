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
      });
    }

    const bucket = bySection.get(sectionName);
    bucket.total += 1;

    if (row.selected_option !== null && row.selected_option !== undefined) {
      bucket.attempted += 1;
      if (Number(row.selected_option) === Number(q.correct_option)) {
        bucket.correct += 1;
      }
    }
  });

  return Array.from(bySection.values())
    .filter((s) => s.attempted > 0)
    .map((s) => ({
      ...s,
      accuracy: Number(((s.correct / s.attempted) * 100).toFixed(1)),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);
}
