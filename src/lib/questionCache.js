const TEST_PREFIX = 'rm_qcache_test_';
const SOLUTION_PREFIX = 'rm_qcache_sol_';
const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000;

function readEntry(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.questions)) return null;
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed.questions;
  } catch {
    return null;
  }
}

function writeEntry(key, questions, ttlMs = DEFAULT_TTL_MS) {
  if (typeof window === 'undefined' || !Array.isArray(questions)) return;
  try {
    window.sessionStorage.setItem(
      key,
      JSON.stringify({
        questions,
        expiresAt: Date.now() + ttlMs,
      })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getCachedTestQuestions(testId, userId = '') {
  if (!testId) return null;
  return readEntry(`${TEST_PREFIX}${testId}_${userId || 'anon'}`);
}

export function setCachedTestQuestions(testId, userId = '', questions = []) {
  if (!testId || !Array.isArray(questions) || questions.length === 0) return;
  // Strip answer keys defensively even if caller already removed them
  const safe = questions.map(
    ({
      correct_option: _c,
      explanation_en: _ee,
      explanation_hi: _eh,
      shortcut_en: _se,
      shortcut_hi: _sh,
      formula: _f,
      common_mistake_en: _cme,
      common_mistake_hi: _cmh,
      ...rest
    }) => rest
  );
  writeEntry(`${TEST_PREFIX}${testId}_${userId || 'anon'}`, safe);
}

export function clearCachedTestQuestions(testId, userId = '') {
  if (typeof window === 'undefined' || !testId) return;
  try {
    window.sessionStorage.removeItem(`${TEST_PREFIX}${testId}_${userId || 'anon'}`);
  } catch {
    // Ignore storage errors
  }
}

export function getCachedSolutionQuestions(attemptId, userId = '') {
  if (!attemptId) return null;
  return readEntry(`${SOLUTION_PREFIX}${attemptId}_${userId || 'anon'}`);
}

export function setCachedSolutionQuestions(attemptId, userId = '', questions = []) {
  if (!attemptId || !Array.isArray(questions) || questions.length === 0) return;
  writeEntry(`${SOLUTION_PREFIX}${attemptId}_${userId || 'anon'}`, questions);
}
