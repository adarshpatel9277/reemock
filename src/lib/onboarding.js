export const COMPETITIVE_CATEGORIES = [
  { slug: 'ssc', label: 'SSC', hint: 'CGL, CHSL, CPO, MTS, GD' },
  { slug: 'police', label: 'Police', hint: 'UP Police SI, Constable, Delhi Police' },
  { slug: 'railways', label: 'Railways', hint: 'RRB NTPC, Group D, ALP, JE' },
  { slug: 'banking', label: 'Banking', hint: 'IBPS PO/Clerk, SBI, RBI' },
  { slug: 'upsc-state-psc', label: 'UPSC & State PSC', hint: 'IAS, UPPSC, BPSC, RO/ARO' },
  { slug: 'teaching', label: 'Teaching', hint: 'CTET, UPTET, KVS, Super TET' },
  { slug: 'defence', label: 'Defence', hint: 'NDA, CDS, AFCAT, Agniveer' },
  { slug: 'engineering-medical', label: 'Engineering & Medical', hint: 'JEE, NEET, CUET' },
];

export const UNIVERSITY_COURSES = [
  { slug: 'ba', label: 'B.A.', full: 'Bachelor of Arts' },
  { slug: 'bsc', label: 'B.Sc.', full: 'Bachelor of Science' },
  { slug: 'bca', label: 'B.C.A.', full: 'Bachelor of Computer Applications' },
  { slug: 'bcom', label: 'B.Com.', full: 'Bachelor of Commerce' },
  { slug: 'bba', label: 'B.B.A.', full: 'Bachelor of Business Administration' },
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6];

export const INDIAN_PHONE_RE = /^[6-9]\d{9}$/;

export const ALLOWED_CATEGORY_SLUGS = new Set(
  COMPETITIVE_CATEGORIES.map((c) => c.slug)
);
export const ALLOWED_COURSE_SLUGS = new Set(
  UNIVERSITY_COURSES.map((c) => c.slug)
);

export function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function formatGoalLabel(profile) {
  if (!profile) return '';
  const track = String(profile.target_track || '').toLowerCase();
  const cats = Array.isArray(profile.target_categories)
    ? profile.target_categories
    : [];
  const catLabels = cats
    .map((slug) => COMPETITIVE_CATEGORIES.find((c) => c.slug === slug)?.label)
    .filter(Boolean);
  const courseLabel = UNIVERSITY_COURSES.find(
    (c) => c.slug === profile.target_course
  )?.label;
  const semLabel = profile.target_semester
    ? `Sem ${profile.target_semester}`
    : '';
  const uniLabel = courseLabel
    ? semLabel
      ? `${courseLabel} • ${semLabel}`
      : courseLabel
    : '';

  if (track === 'both' && catLabels.length > 0 && uniLabel) {
    return `${catLabels.slice(0, 2).join(', ')} • ${uniLabel}`;
  }
  if (track === 'university' && uniLabel) return uniLabel;
  if (catLabels.length === 1) return catLabels[0];
  if (catLabels.length === 2) return `${catLabels[0]} & ${catLabels[1]}`;
  if (catLabels.length > 2) {
    return `${catLabels[0]}, ${catLabels[1]} +${catLabels.length - 2}`;
  }
  if (uniLabel) return uniLabel;
  return profile.target_exam || '';
}
