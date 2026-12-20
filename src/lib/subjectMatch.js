export function normalizeMatchText(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// Ordered from most-specific domains to broad GK/GS so "General Intelligence & Reasoning"
// always scores higher for Reasoning than for General Awareness.
const DOMAIN_GROUPS = [
  {
    key: 'csat',
    score: 65,
    subjectTokens: ['csat'],
    textNeedles: ['csat', 'comprehension', 'quantitative', 'quant', 'reasoning', 'english comprehension'],
  },
  {
    key: 'general_aptitude',
    score: 62,
    subjectTokens: ['general aptitude'],
    textNeedles: ['general aptitude', 'quantitative', 'quant', 'algebra', 'reasoning', 'verbal', 'english'],
  },
  { key: 'hindi', score: 60, subjectTokens: ['hindi'], textNeedles: ['hindi'] },
  {
    key: 'english',
    score: 60,
    subjectTokens: ['english'],
    textNeedles: ['english', 'comprehension', 'error spotting', 'cloze', 'para-jumbles', 'grammar', 'vocab'],
  },
  {
    key: 'reasoning',
    score: 60,
    subjectTokens: ['reasoning', 'mental aptitude', 'iq', 'intelligence'],
    textNeedles: [
      'reasoning',
      'intelligence',
      'puzzle',
      'mental aptitude',
      'syllogism',
      'inequalities',
      'alphanumeric',
      'input-output',
      'coding',
      'policing',
      'iq',
    ],
  },
  {
    key: 'quant',
    score: 60,
    subjectTokens: ['quantitative', 'mathematics', 'maths', 'numerical', 'elementary math', 'arithmetic'],
    textNeedles: [
      'quantitative',
      'quant',
      'mathematics',
      'maths',
      'math',
      'numerical',
      'arithmetic',
      'algebra',
      'calculus',
      'geometry',
      'trigonometry',
      'mensuration',
      'probability',
      'quadratic',
      'caselet',
      'data sufficiency',
      'di',
    ],
  },
  {
    key: 'computer',
    score: 60,
    subjectTokens: ['computer', 'information technology', 'it'],
    textNeedles: ['computer', 'software', 'database', 'operating system', 'network', 'cyber'],
  },
  {
    key: 'physics',
    score: 60,
    subjectTokens: ['physics'],
    textNeedles: ['physics', 'mechanics', 'optics', 'electromagnetism', 'quantum'],
  },
  {
    key: 'chemistry',
    score: 60,
    subjectTokens: ['chemistry'],
    textNeedles: ['chemistry', 'organic', 'inorganic'],
  },
  {
    key: 'biology',
    score: 60,
    subjectTokens: ['biology', 'botany', 'zoology'],
    textNeedles: ['biology', 'botany', 'zoology', 'genetics', 'physiology'],
  },
  {
    key: 'pedagogy',
    score: 60,
    subjectTokens: ['child development', 'pedagogy', 'cdp', 'teaching'],
    textNeedles: ['pedagogy', 'child development', 'cdp', 'teaching', 'inclusive education', 'rte act', 'ncf'],
  },
  {
    key: 'up_special',
    score: 55,
    subjectTokens: ['up special', 'uttar pradesh', 'up gk'],
    textNeedles: ['up special', 'up gk', 'uttar pradesh', 'odop'],
  },
  {
    key: 'law',
    score: 55,
    subjectTokens: ['law', 'mool vidhi', 'moolvidhi', 'constitution'],
    textNeedles: ['moolvidhi', 'mool vidhi', 'bns', 'bnss', 'bsa', 'constitution', 'polity', 'law'],
  },
  {
    key: 'science',
    score: 48,
    subjectTokens: ['general science', 'science'],
    textNeedles: ['general science', 'science', 'physics', 'chemistry', 'biology', 'biotech', 'space'],
  },
  {
    key: 'economy',
    score: 45,
    subjectTokens: ['economy', 'economics', 'banking awareness', 'financial', 'monetary', 'rbi', 'insurance'],
    textNeedles: ['economy', 'economics', 'banking awareness', 'financial', 'rbi', 'monetary', 'insurance'],
  },
  {
    key: 'commerce',
    score: 50,
    subjectTokens: ['commerce', 'accounting', 'costing'],
    textNeedles: ['commerce', 'accounting', 'costing'],
  },
  {
    key: 'rural_dev',
    score: 50,
    subjectTokens: ['rural dev', 'rural development'],
    textNeedles: ['rural development', 'rural dev', 'panchayat'],
  },
  {
    key: 'polity',
    score: 45,
    subjectTokens: ['polity', 'governance'],
    textNeedles: ['polity', 'governance', 'constitution', 'reports, schemes'],
  },
  {
    key: 'history',
    score: 45,
    subjectTokens: ['history'],
    textNeedles: ['history', 'ancient', 'medieval', 'art culture'],
  },
  {
    key: 'geography',
    score: 45,
    subjectTokens: ['geography', 'environment', 'ecology'],
    textNeedles: ['geography', 'environment', 'ecology'],
  },
  {
    key: 'gk',
    score: 30,
    subjectTokens: ['general knowledge', 'general awareness', 'general studies', 'gk', 'ga', 'gs', 'current affairs', 'static gk'],
    textNeedles: [
      'general knowledge',
      'general awareness',
      'general studies',
      'static gk',
      'current affairs',
      'gk',
      'history',
      'geography',
      'ecology',
      'polity',
      'governance',
      'economy',
      'science',
      'railways',
      'rail tech',
      'culture',
      'awards',
      'armed forces',
      'up gk',
    ],
  },
];

function containsNeedle(text, needle) {
  if (!text || !needle) return false;
  if (needle.length <= 2) {
    return new RegExp(`\\b${needle}\\b`).test(text);
  }
  return text.includes(needle);
}

function getSubjectParts(subjectName) {
  return normalizeMatchText(subjectName)
    .split(/[/&,]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
}

export function scoreTextAgainstSubject(text, subjectName) {
  const hay = normalizeMatchText(text);
  const normSubj = normalizeMatchText(subjectName);
  if (!hay || !normSubj) return 0;

  if (hay === normSubj) return 100;

  const parts = getSubjectParts(subjectName);
  if (parts.some((p) => p === hay)) return 85;
  if (hay.includes(normSubj)) return 75;

  let best = 0;
  for (const part of parts) {
    if (part.length >= 3 && containsNeedle(hay, part)) {
      best = Math.max(best, 70);
    }
  }

  for (const group of DOMAIN_GROUPS) {
    const subjBelongs = group.subjectTokens.some((tok) => containsNeedle(normSubj, tok));
    if (!subjBelongs) continue;
    if (group.textNeedles.some((needle) => containsNeedle(hay, needle))) {
      best = Math.max(best, group.score);
    }
  }

  return best;
}

export function questionMatchesExamSubject(q, subjectName) {
  if (scoreTextAgainstSubject(q?.section_name, subjectName) > 0) return true;
  if (scoreTextAgainstSubject(q?.subject, subjectName) > 0) return true;
  // Avoid noisy short-needle matches on chapter names; require full >= 3 char tokens or exact part
  const ch = normalizeMatchText(q?.chapter_name);
  if (!ch) return false;
  const normSubj = normalizeMatchText(subjectName);
  if (ch.includes(normSubj)) return true;
  for (const group of DOMAIN_GROUPS) {
    const subjBelongs = group.subjectTokens.some((tok) => containsNeedle(normSubj, tok));
    if (!subjBelongs) continue;
    if (group.textNeedles.some((needle) => needle.length >= 4 && ch.includes(needle))) {
      return true;
    }
  }
  return false;
}

export function pickBestSubjectForMock(mock, examSubjects = []) {
  if (!mock || !Array.isArray(examSubjects) || examSubjects.length === 0) {
    return null;
  }
  if (mock.exam_subject_id) {
    const direct = examSubjects.find((s) => s.id === mock.exam_subject_id);
    if (direct) return direct;
  }
  if (mock.test_type !== 'sectional' && mock.test_type !== 'topic') {
    return null;
  }

  // Prefer mock.subject_name first; only inspect mock.title when subject_name has no confident match.
  const primaryText = normalizeMatchText(mock.subject_name);
  let bestSubj = null;
  let bestScore = 0;

  if (primaryText && primaryText !== 'general' && primaryText !== 'mixed practice') {
    for (const subj of examSubjects) {
      const score = scoreTextAgainstSubject(primaryText, subj.name);
      if (score > bestScore) {
        bestScore = score;
        bestSubj = subj;
      }
    }
  }

  if (bestScore >= 30) return bestSubj;

  // Fallback to title matching (skip exam name prefix before "—" when present).
  const rawTitle = String(mock.title || '');
  const titleAfterDash = rawTitle.includes('—') ? rawTitle.split('—').slice(1).join(' ') : rawTitle;
  for (const subj of examSubjects) {
    const score = scoreTextAgainstSubject(titleAfterDash, subj.name);
    if (score > bestScore) {
      bestScore = score;
      bestSubj = subj;
    }
  }

  return bestScore >= 45 ? bestSubj : null;
}

const BROAD_GK_KEYS = new Set([
  'gk',
  'history',
  'geography',
  'polity',
  'economy',
  'science',
  'up_special',
]);

// Composite paper labels that span multiple core sections; only match in Pass 1 (subjectTokens).
const COMPOSITE_PAPER_KEYS = new Set(['csat', 'general_aptitude']);

// Core single-subject targets where multi-subject bundle labels (e.g. "Social Studies & Hindi") must not leak in.
const STRICT_SINGLE_SUBJECT_KEYS = new Set([
  'hindi',
  'english',
  'reasoning',
  'quant',
  'computer',
]);

function stripNonSciencePhrases(normText) {
  return normText.replace(/\b(political|social|computer)\s+sciences?\b/g, ' ');
}

function groupTokenMatches(group, normText) {
  const haystack =
    group.key === 'science' ? stripNonSciencePhrases(normText) : normText;
  return group.subjectTokens.some((tok) => containsNeedle(haystack, tok));
}

function isMultiDomainBundle(normText, targetKey) {
  if (!normText || !STRICT_SINGLE_SUBJECT_KEYS.has(targetKey)) return false;
  if (normText.includes('social studies')) return true;
  for (const group of DOMAIN_GROUPS) {
    if (group.key === targetKey || COMPOSITE_PAPER_KEYS.has(group.key)) continue;
    if (group.key === 'gk' || group.key === 'economy') continue;
    if (groupTokenMatches(group, normText)) return true;
  }
  return false;
}

/**
 * Classifies a subject/section label into its single highest-scoring canonical domain key.
 */
export function getCanonicalSubjectKey(text) {
  const norm = normalizeMatchText(text);
  if (!norm || norm === 'all' || norm === 'general' || norm === 'mixed practice') {
    return null;
  }

  let bestKey = null;
  let bestScore = 0;

  for (const group of DOMAIN_GROUPS) {
    if (groupTokenMatches(group, norm) && group.score > bestScore) {
      bestScore = group.score;
      bestKey = group.key;
    }
  }

  if (bestKey) return bestKey;

  for (const group of DOMAIN_GROUPS) {
    if (COMPOSITE_PAPER_KEYS.has(group.key)) continue;
    const haystack = group.key === 'science' ? stripNonSciencePhrases(norm) : norm;
    const matched = group.textNeedles.some(
      (needle) => needle.length >= 4 && containsNeedle(haystack, needle)
    );
    if (matched && group.score > bestScore) {
      bestScore = group.score;
      bestKey = group.key;
    }
  }

  return bestKey;
}

/**
 * Strict subject filter for 1v1 Custom Battle Rooms — zero cross-subject leakage.
 */
export function questionStrictlyMatchesSubject(q, targetSubject) {
  const normTarget = normalizeMatchText(targetSubject);
  if (!normTarget || normTarget === 'all') return true;

  const s1 = normalizeMatchText(q?.subject);
  const s2 = normalizeMatchText(q?.section_name);
  if (!s1 && !s2) return false;

  if (s1 === normTarget || s2 === normTarget) return true;

  const targetKey = getCanonicalSubjectKey(targetSubject);
  if (!targetKey) return false;

  if (isMultiDomainBundle(s1 || s2, targetKey)) return false;

  const qKey = getCanonicalSubjectKey(s1) || getCanonicalSubjectKey(s2);
  if (!qKey) return false;

  if (targetKey === 'gk') {
    return BROAD_GK_KEYS.has(qKey);
  }

  return qKey === targetKey;
}

export function getCompetitiveMockSortRank(mock) {
  const isGenerated =
    Boolean(mock?.exam_subject_id) ||
    /\bSectional Mock #\d+/i.test(String(mock?.title || ''));
  if (mock?.test_type === 'sectional' && !isGenerated) return 0;
  if (mock?.test_type === 'topic') return 1;
  if (mock?.test_type === 'sectional' && isGenerated) return 2;
  return 3;
}
