export const UNIVERSITY_ALL_PASS_KEY = 'uni:all';

const CATEGORY_PASS_KEY_MAP = {
  ssc: 'cat:ssc',
  police: 'cat:police',
  railways: 'cat:railways',
  railway: 'cat:railways',
  banking: 'cat:banking',
  bank: 'cat:banking',
  'upsc-state-psc': 'cat:upsc-psc',
  'upsc-psc': 'cat:upsc-psc',
  upsc: 'cat:upsc-psc',
  teaching: 'cat:teaching',
  defence: 'cat:defence',
  defense: 'cat:defence',
  'engineering-medical': 'cat:eng-med',
  'eng-med': 'cat:eng-med',
};

const COURSE_PASS_KEY_MAP = {
  ba: 'uni:ba',
  bsc: 'uni:bsc',
  bca: 'uni:bca',
  bcom: 'uni:bcom',
  bba: 'uni:bba',
};

function normalizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCategoryPassKey(categorySlug) {
  const key = normalizeSlug(categorySlug);
  return CATEGORY_PASS_KEY_MAP[key] || null;
}

export function getCoursePassKey(courseSlug) {
  const key = normalizeSlug(courseSlug);
  return COURSE_PASS_KEY_MAP[key] || null;
}

export function formatPassExpiry(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
