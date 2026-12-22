import { normalizeMatchText, pickBestSubjectForMock } from '@/lib/subjectMatch';

/**
 * Pure-JS canonical subject inference & natural sorting helper.
 * Used across all 8 competitive exam sectors (ZERO TypeScript).
 */

const GENERIC_SUBJECT_LABELS = new Set([
  '',
  'general',
  'mixed',
  'mixed practice',
  'combined',
  'combined tier-i paper',
  'combined paper',
  'full mock',
  'full length',
  'full-length',
  'all subjects',
  'unknown',
]);

// Ordered from most-specific domains to broadest so topic titles map accurately.
const CANONICAL_RULES = [
  {
    key: 'computer',
    label: 'Computer Knowledge',
    shortLabel: 'Computer',
    patterns: [
      /\b(computer|cyber\s*security|cyber|networking|network|internet|ms\s*word|ms\s*excel|excel|powerpoint|operating\s*system|dbms|database|sql|hardware|software|keyboard\s*shortcut|browser|email|malware|virus|trojan|cpu|memory\s*unit|it\s*literacy)\b/i,
    ],
  },
  {
    key: 'quant',
    label: 'Quantitative Aptitude',
    shortLabel: 'Quant',
    patterns: [
      /\b(quantitative|quant|mathematics|maths|math|numerical\s*ability|arithmetic|elementary\s*math)\b/i,
      /\b(ratio|partnership|ages?|percentage|profit\s*&?\s*loss|discount|simple\s*&?\s*compound|compound\s*interest|simple\s*interest|si\s*&?\s*ci|mixture|alligation|time\s*&?\s*work|pipes?|cisterns?|time\s*,?\s*speed|speed\s*&?\s*distance|trains?|boats?|streams?|averages?|number\s*system|lcm|hcf|simplification|approximation|bodmas|divisibility|remainder|surds?|indices|fractions?|decimals?)\b/i,
      /\b(algebra|quadratic|linear\s*eq|polynomials?|progressions?|ap\s*\/\s*gp|geometry|coordinate\s*geometry|triangles?|circles?|quadrilaterals?|polygons?|mensuration|trigonometry|heights?\s*&?\s*distances?|calculus|differential|integration|limits?|matrices|determinants?|vectors?|permutations?|combinations?|p\s*&?\s*c|probability|statistics|data\s*interpretation|caselet|data\s*sufficiency|quantity\s*comparison|missing\s*series|wrong\s*series|number\s*series)\b/i,
    ],
  },
  {
    key: 'reasoning',
    label: 'Reasoning',
    shortLabel: 'Reasoning',
    patterns: [
      /\b(reasoning|general\s*intelligence|mental\s*aptitude|mental\s*ability|iq|logical)\b/i,
      /\b(number\s*&?\s*alphabet\s*series|alphabet\s*&?\s*letter\s*series|letter\s*series|alphanumeric|coding[\s&-]*decoding|analogy|analogies|classification|odd\s*one\s*out|blood\s*relation|direction\s*sense|directions?|syllogism|venn\s*diagram|seating\s*arrangement|puzzles?|ranking|order\s*&?\s*ranking|calendar|clock|inequalities|inequality|input[\s-]*output|mirror\s*image|water\s*image|paper\s*folding|embedded\s*figure|dice|cubes?|statement\s*&?\s*conclusion|assumption|inference|course\s*of\s*action|non[\s-]*verbal|decision\s*making|spatial|dot\s*situation|critical\s*reasoning)\b/i,
    ],
  },
  {
    key: 'english',
    label: 'English',
    shortLabel: 'English',
    patterns: [
      /\b(english|comprehension|grammar|vocabulary|vocab|error\s*spotting|spot\s*the\s*error|sentence\s*improvement|phrase\s*replacement|cloze|para[\s-]*jumble|sentence\s*rearrangement|fill\s*in\s*the\s*blank|fillers?|synonyms?|antonyms?|idioms?|phrases?|one[\s-]*word|spelling|active\s*\/?\s*passive|voice|narration|direct\s*\/?\s*indirect|word\s*swap|reading\s*comprehension|rc|verbal\s*ability|prepositions?|tenses?|articles?)\b/i,
    ],
  },
  {
    key: 'hindi',
    label: 'General Hindi',
    shortLabel: 'Hindi',
    patterns: [
      /\b(hindi|samas|sandhi|alankar|chhand|ras|tatsam|tadbhav|vilom|paryayvachi|muhavare|lokokti|vartani)\b/i,
      /(हिंदी|संधि|समास|अलंकार|छंद|रस|तत्सम|तद्भव|विलोम|पर्यायवाची|मुहावरे|लोकोक्ति|वर्तनी|गद्यांश|व्याकरण)/,
    ],
  },
  {
    key: 'pedagogy',
    label: 'Child Development & Pedagogy',
    shortLabel: 'CDP',
    patterns: [
      /\b(cdp|pedagogy|child\s*development|child\s*psychology|teaching\s*methodology|inclusive\s*education|rte\s*act|ncf|nep[\s-]*2020|piaget|vygotsky|kohlberg|gardner|cce|cwsn|learning\s*theories|fln|educational\s*psychology)\b/i,
    ],
  },
  {
    key: 'law',
    label: 'Mool Vidhi & Constitution',
    shortLabel: 'Law & Polity',
    patterns: [
      /\b(mool\s*vidhi|moolvidhi|ipc|crpc|bns|bnss|bsa|motor\s*vehicles?\s*act|sc\/st\s*act|rti\s*act|criminal\s*law|jurisprudence|legal\s*studies)\b/i,
    ],
  },
  {
    key: 'physics',
    label: 'Physics',
    shortLabel: 'Physics',
    patterns: [
      /\b(physics|mechanics|kinematics|electrostatics|electromagnetism|magnetism|optics|thermodynamics|modern\s*physics|semiconductors?|gravitation|rotational|waves?|shm|fluid\s*mechanics|current\s*electricity)\b/i,
    ],
  },
  {
    key: 'chemistry',
    label: 'Chemistry',
    shortLabel: 'Chemistry',
    patterns: [
      /\b(chemistry|organic|inorganic|physical\s*chemistry|periodic\s*table|chemical\s*bonding|stoichiometry|equilibrium|electrochemistry|kinetics|acids?\s*,?\s*bases?|hydrocarbons?|biomolecules|polymers?|coordination\s*compounds?)\b/i,
    ],
  },
  {
    key: 'biology',
    label: 'Biology',
    shortLabel: 'Biology',
    patterns: [
      /\b(biology|botany|zoology|genetics|physiology|anatomy|microbiology|biotechnology|evolution|human\s*health|plant\s*kingdom|animal\s*kingdom|cell\s*cycle|reproduction|endocrine|nutrition|vitamins?|diseases?)\b/i,
    ],
  },
  {
    key: 'science',
    label: 'General Science',
    shortLabel: 'Science',
    patterns: [
      /\b(general\s*science|everyday\s*science|life\s*science|science\s*&?\s*tech|space\s*&?\s*nuclear|sci[\s-]*tech)\b/i,
    ],
  },
  {
    key: 'banking_economy',
    label: 'Economy & Banking',
    shortLabel: 'Economy',
    patterns: [
      /\b(banking\s*awareness|financial\s*awareness|financial\s*markets?|monetary\s*policy|fiscal\s*policy|rbi\s*circulars?|basel|npas?|sarfaesi|insurance|economy|economics|indian\s*economy|economic\s*survey|union\s*budget|inflation|gdp|macroeconomics|esi|ard|rural\s*credit)\b/i,
    ],
  },
  {
    key: 'gk',
    label: 'General Awareness',
    shortLabel: 'GA / GK',
    patterns: [
      /\b(general\s*awareness|general\s*knowledge|general\s*studies|static\s*gk|current\s*affairs|gk|ga|gs)\b/i,
      /\b(history|ancient|medieval|modern\s*indian|freedom\s*struggle|national\s*movement|geography|rivers?|mountains?|soils?|monsoon|climate|polity|constitution|parliament|judiciary|panchayati\s*raj|governance|environment|ecology|biodiversity|art\s*&?\s*culture|monuments?|dances?|festivals?|awards?|sports|books?\s*&?\s*authors?|up\s*special|up\s*gk|uttar\s*pradesh|bihar\s*special|rural\s*development|schemes?|flagship)\b/i,
    ],
  },
];

const SHORT_LABEL_BY_KEY = Object.fromEntries(
  CANONICAL_RULES.map((r) => [r.key, r.shortLabel])
);

function makeShortLabel(label, key) {
  if (key && SHORT_LABEL_BY_KEY[key]) return SHORT_LABEL_BY_KEY[key];
  const s = String(label || '').trim();
  if (/quantitative|mathematics|maths|numerical/i.test(s)) return 'Quant';
  if (/intelligence.*reasoning|reasoning|mental aptitude/i.test(s)) return 'Reasoning';
  if (/english/i.test(s)) return 'English';
  if (/general awareness|general knowledge|general studies/i.test(s)) return 'GA / GK';
  if (/computer/i.test(s)) return 'Computer';
  if (/hindi/i.test(s)) return 'Hindi';
  if (/pedagogy|child development/i.test(s)) return 'CDP';
  if (/science/i.test(s)) return 'Science';
  if (/mool\s*vidhi|law/i.test(s)) return 'Law & Polity';
  if (/banking|financial|economy/i.test(s)) return 'Economy';
  return s.length > 20 ? `${s.slice(0, 18).trim()}…` : s;
}

function matchCanonicalRule(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;
  for (const rule of CANONICAL_RULES) {
    if (rule.patterns.some((rx) => rx.test(clean))) {
      return rule;
    }
  }
  return null;
}

function extractTitleAfterDash(title) {
  const raw = String(title || '');
  return raw.includes('—')
    ? raw.split('—').slice(1).join(' ').trim()
    : raw.trim();
}

/**
 * Detects misplaced University NEP-2020 / B.A. / B.C.A. / B.Sc. / B.Com. / B.B.A.
 * core mocks accidentally attached to competitive exams.
 * Keeps legitimate Teaching pedagogy mocks (e.g. CTET / UP TGT-PGT "Inclusive Education, NEP-2020...").
 */
export function isMisplacedUniversityMock(mock) {
  if (!mock || mock.university_subject_id) return false;
  const subj = String(mock.subject_name || '').trim();
  const title = String(mock.title || '').trim();
  if (
    /^(university|b\.a\.|b\.sc\.|b\.com\.|b\.c\.a\.|b\.b\.a\.|interdisciplinary)\s+nep-2020/i.test(
      subj
    )
  ) {
    return true;
  }
  if (
    /\b(university nep-2020 core|b\.a\. nep-2020 core|interdisciplinary nep-2020)\b/i.test(
      title
    )
  ) {
    return true;
  }
  if (/\b(b\.c\.a\.|b\.b\.a\.|b\.com\.|b\.sc\.|b\.a\.)\s*—\s*/i.test(title)) {
    return true;
  }
  return false;
}

/**
 * Infers the canonical parent Subject for any competitive Sectional or Topic-Wise mock.
 * Returns `{ key, label, shortLabel, matchedExamSubjectId }`.
 */
export function inferTestSubject(mock, examSubjects = []) {
  // 1. Direct FK match when present
  if (mock?.exam_subject_id && Array.isArray(examSubjects)) {
    const direct = examSubjects.find((s) => s.id === mock.exam_subject_id);
    if (direct) {
      const rule = matchCanonicalRule(direct.name);
      return {
        key: rule?.key || normalizeMatchText(direct.slug || direct.name),
        label: direct.name,
        shortLabel: makeShortLabel(direct.name, rule?.key),
        matchedExamSubjectId: direct.id,
      };
    }
  }

  // 2. Try subject_name / topic_name / title against exam's own subjects first
  const matchedExamSubj = pickBestSubjectForMock(mock, examSubjects);
  const rawSubjName = String(mock?.subject_name || '').trim();
  const isGenericSubj = GENERIC_SUBJECT_LABELS.has(
    normalizeMatchText(rawSubjName)
  );
  const titleDetail = extractTitleAfterDash(mock?.title);

  // For specific sub-subjects like "Computer Awareness" that aren't in a 4-subject exam table,
  // prefer the more accurate title/subject canonical rule before falling back to a broad exam subject.
  const primaryRule =
    (!isGenericSubj ? matchCanonicalRule(rawSubjName) : null) ||
    matchCanonicalRule(mock?.topic_name) ||
    matchCanonicalRule(titleDetail);

  if (matchedExamSubj) {
    const examSubjRule = matchCanonicalRule(matchedExamSubj.name);
    // Keep exam's canonical subject label unless the mock is clearly Computer/Hindi/Law/Science
    // while matched to a generic bucket like General Awareness.
    if (
      !primaryRule ||
      primaryRule.key === examSubjRule?.key ||
      (primaryRule.key === 'science' && examSubjRule?.key === 'gk')
    ) {
      return {
        key:
          examSubjRule?.key ||
          normalizeMatchText(matchedExamSubj.slug || matchedExamSubj.name),
        label: matchedExamSubj.name,
        shortLabel: makeShortLabel(matchedExamSubj.name, examSubjRule?.key),
        matchedExamSubjectId: matchedExamSubj.id,
      };
    }
  }

  // 3. Pure canonical rule match (covers Computer, Hindi, Law, Physics, Chem, Bio, etc.)
  if (primaryRule) {
    return {
      key: primaryRule.key,
      label: primaryRule.label,
      shortLabel: primaryRule.shortLabel,
      matchedExamSubjectId: matchedExamSubj?.id || null,
    };
  }

  // 4. Preserve non-generic explicit subject_name as last resort
  if (!isGenericSubj && rawSubjName) {
    return {
      key: normalizeMatchText(rawSubjName).replace(/[^a-z0-9]+/g, '-'),
      label: rawSubjName,
      shortLabel: makeShortLabel(rawSubjName, null),
      matchedExamSubjectId: null,
    };
  }

  return {
    key: 'mixed',
    label: 'Mixed Practice',
    shortLabel: 'Mixed',
    matchedExamSubjectId: null,
  };
}

/**
 * Extracts natural numeric mock index (e.g., "#05" -> 5, "Mock #40" -> 40).
 */
export function extractMockNumber(title) {
  const raw = String(title || '');
  const hashMatch = raw.match(/#\s*0*(\d+)\b/);
  if (hashMatch) return Number(hashMatch[1]);
  const setMatch = raw.match(/\b(?:mock|set|paper|test)\s*0*(\d+)\b/i);
  if (setMatch) return Number(setMatch[1]);
  return null;
}

/**
 * Natural ascending sort:
 * - Sectional mocks: grouped by canonical subject, original named sectionals first, then #01, #02, #03...
 * - Topic-wise tests: grouped by canonical subject, sorted alphabetically by topic title.
 * - Full-length mocks: natural ascending order (#01, #02, ...).
 */
export function sortMocksNaturally(mocks = []) {
  return [...(mocks ?? [])].sort((a, b) => {
    const typeA = a?.test_type || '';
    const typeB = b?.test_type || '';

    if (typeA === 'topic' && typeB === 'topic') {
      const subjDiff = String(a?.canonicalSubject?.label || '').localeCompare(
        String(b?.canonicalSubject?.label || '')
      );
      if (subjDiff !== 0) return subjDiff;
      return String(extractTitleAfterDash(a?.title)).localeCompare(
        String(extractTitleAfterDash(b?.title)),
        undefined,
        { numeric: true, sensitivity: 'base' }
      );
    }

    if (typeA === 'sectional' && typeB === 'sectional') {
      const subjDiff = String(a?.canonicalSubject?.label || '').localeCompare(
        String(b?.canonicalSubject?.label || '')
      );
      if (subjDiff !== 0) return subjDiff;
    }

    const numA = extractMockNumber(a?.title);
    const numB = extractMockNumber(b?.title);
    const hasNumA = numA !== null;
    const hasNumB = numB !== null;

    // Non-numbered original sectionals precede #01, #02, #03...
    if (hasNumA !== hasNumB) return hasNumA ? 1 : -1;
    if (hasNumA && hasNumB && numA !== numB) return numA - numB;

    return String(a?.title || '').localeCompare(String(b?.title || ''), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });
}
