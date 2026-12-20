const EXACT_STUDENT_KEYS = [
  'nullmock_device_token',
  'nullmock_ref_code',
];

const STUDENT_PREFIXES = [
  'nullmock_draft_',
  'nullmock_google_name_',
  'reemock_draft_',
  'reemock_timer_',
];

/**
 * Clears student-specific browser storage keys on logout so shared devices never leak drafts or tokens.
 */
export function clearStudentBrowserState() {
  if (typeof window === 'undefined') return;
  try {
    for (const key of EXACT_STUDENT_KEYS) {
      window.localStorage.removeItem(key);
    }
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && STUDENT_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage access errors
  }
}
