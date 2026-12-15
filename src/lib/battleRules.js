export const BATTLE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const BATTLE_LENGTH_OPTIONS = [
  { count: 10, durationSeconds: 480, label: '10 Qs (8 Min)' },
  { count: 15, durationSeconds: 720, label: '15 Qs (12 Min)' },
  { count: 25, durationSeconds: 1200, label: '25 Qs (20 Min)' },
];

export const MAX_BATTLE_PARTICIPANTS = 10;

export function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * BATTLE_ALPHABET.length);
    code += BATTLE_ALPHABET[idx];
  }
  return code;
}

export function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function getBattleMarkingScheme(examSlug) {
  if (String(examSlug || '').toLowerCase().startsWith('university:')) {
    return { positive: 1, negative: 0, label: '+1 / 0' };
  }
  return { positive: 2, negative: 0.5, label: '+2 / -0.5' };
}

export function gradeBattleAnswers({
  questions = [],
  answersMap = {},
  positive = 2,
  negative = 0.5,
}) {
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let answeredCount = 0;

  for (const q of questions) {
    const rawVal = answersMap?.[q.id];
    const selected =
      rawVal !== null && rawVal !== undefined && rawVal !== ''
        ? Number(rawVal)
        : null;

    if (selected === null || Number.isNaN(selected)) {
      unattemptedCount += 1;
    } else {
      answeredCount += 1;
      if (selected === Number(q.correct_option)) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    }
  }

  const score = Number(
    (correctCount * Number(positive) - wrongCount * Number(negative)).toFixed(2)
  );
  const attempted = correctCount + wrongCount;
  const accuracy =
    attempted > 0 ? Number(((correctCount / attempted) * 100).toFixed(1)) : 0;

  return {
    answeredCount,
    correctCount,
    wrongCount,
    unattemptedCount,
    score,
    accuracy,
  };
}

export function sortBattleParticipants(participants = []) {
  return [...participants].sort((a, b) => {
    const scoreDiff = Number(b?.score || 0) - Number(a?.score || 0);
    if (scoreDiff !== 0) return scoreDiff;

    const accDiff = Number(b?.accuracy || 0) - Number(a?.accuracy || 0);
    if (accDiff !== 0) return accDiff;

    if (Boolean(a?.is_finished) !== Boolean(b?.is_finished)) {
      return a?.is_finished ? -1 : 1;
    }

    return Number(a?.time_taken_seconds || 0) - Number(b?.time_taken_seconds || 0);
  });
}

export function formatBattleTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
