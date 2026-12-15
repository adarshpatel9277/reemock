export const SPEED_MATHS_MODES = [
  {
    id: 'mixed',
    label: 'Daily Mixed Sprint',
    shortLabel: 'Mixed Sprint',
    desc: 'Balanced rotation across squares, percentages, tables, BODMAS & approximation.',
  },
  {
    id: 'squares_cubes',
    label: 'Squares, Cubes & Roots',
    shortLabel: 'Squares & Roots',
    desc: '11²–40², 2³–20³, square roots (√256–√1600) & cube roots (∛343–∛8000).',
  },
  {
    id: 'percentages',
    label: 'Fractions ↔ Percentages',
    shortLabel: 'Percentages',
    desc: 'Exact exam fraction percentages like 12.5%, 16.67%, 37.5%, 14.28%.',
  },
  {
    id: 'tables_mult',
    label: 'Fast Tables & Mental Mult.',
    shortLabel: 'Tables & Mult',
    desc: 'Tables 12–29, ×11, ×15, ×25, ×125 tricks & quick 2-digit products.',
  },
  {
    id: 'bodmas',
    label: 'BODMAS & Simplification',
    shortLabel: 'BODMAS',
    desc: 'Clean integer-result multi-step arithmetic & division chains.',
  },
  {
    id: 'approximation',
    label: 'Banking Approximation',
    shortLabel: 'Approximation',
    desc: 'IBPS/SBI PO decimal rounding to nearest integer.',
  },
];

export const SPEED_MATHS_DIFFICULTIES = [
  { id: 'normal', label: 'Normal' },
  { id: 'exam', label: 'Exam Speed' },
  { id: 'pro', label: 'Topper Pro' },
];

export const SPEED_MATHS_STORAGE_KEY = 'reemock_speed_maths_history_v1';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(list) {
  return list[randInt(0, list.length - 1)];
}

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function generatePlausibleOptions(answer) {
  const exact = Number(answer);
  const set = new Set([exact]);

  const deltas = [
    1,
    -1,
    2,
    -2,
    4,
    -4,
    5,
    -5,
    10,
    -10,
    20,
    -20,
    Math.max(3, Math.round(Math.abs(exact) * 0.08)),
    -Math.max(3, Math.round(Math.abs(exact) * 0.08)),
    Math.max(6, Math.round(Math.abs(exact) * 0.15)),
    -Math.max(6, Math.round(Math.abs(exact) * 0.15)),
  ];

  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard += 1;
    const candidate = exact + pickRandom(deltas);
    if (exact >= 0 && candidate <= 0) continue;
    if (candidate !== exact) set.add(candidate);
  }

  let fallbackOffset = 1;
  while (set.size < 4) {
    set.add(exact + fallbackOffset);
    fallbackOffset += 1;
  }

  return shuffleArray(Array.from(set));
}

function makeItem(category, prompt, answer, shortcutHint) {
  const cleanAnswer = Math.round(Number(answer));
  return {
    id: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category,
    prompt,
    answer: cleanAnswer,
    shortcutHint,
    options: generatePlausibleOptions(cleanAnswer),
  };
}

function buildSquareHint(n, ans) {
  if (n >= 26 && n <= 40) {
    const diff = 50 - n;
    const base = 25 - diff;
    return `50-base: (25 − ${diff}) | ${diff}² → ${base}00 + ${diff * diff} = ${ans}`;
  }
  const tens = Math.floor(n / 10) * 10;
  const units = n % 10;
  if (units === 5) {
    const t = Math.floor(n / 10);
    return `Ends in 5: ${t}×${t + 1} followed by 25 → ${ans}`;
  }
  return `(${tens} + ${units})² = ${tens * tens} + ${2 * tens * units} + ${units * units} = ${ans}`;
}

function generateSquaresCubes(difficulty) {
  const roll = randInt(1, 4);

  if (roll === 1) {
    const [minN, maxN] =
      difficulty === 'normal'
        ? [11, 25]
        : difficulty === 'exam'
          ? [13, 35]
          : [18, 40];
    const n = randInt(minN, maxN);
    const ans = n * n;
    return makeItem(
      'squares_cubes',
      `${n}² = ?`,
      ans,
      buildSquareHint(n, ans)
    );
  }

  if (roll === 2) {
    const [minN, maxN] =
      difficulty === 'normal'
        ? [2, 12]
        : difficulty === 'exam'
          ? [4, 16]
          : [7, 20];
    const n = randInt(minN, maxN);
    const ans = n * n * n;
    return makeItem(
      'squares_cubes',
      `${n}³ = ?`,
      ans,
      `${n}² × ${n} = ${n * n} × ${n} = ${ans}`
    );
  }

  if (roll === 3) {
    const [minN, maxN] =
      difficulty === 'normal'
        ? [16, 28]
        : difficulty === 'exam'
          ? [16, 35]
          : [21, 40];
    const n = randInt(minN, maxN);
    const sq = n * n;
    const dec = Math.floor(n / 10) * 10;
    return makeItem(
      'squares_cubes',
      `√${sq} = ?`,
      n,
      `Between ${dec}² (${dec * dec}) & ${dec + 10}² (${(dec + 10) * (dec + 10)}); last digit matches ${n}`
    );
  }

  const [minN, maxN] =
    difficulty === 'normal'
      ? [7, 13]
      : difficulty === 'exam'
        ? [7, 17]
        : [9, 20];
  const n = randInt(minN, maxN);
  const cube = n * n * n;
  return makeItem(
    'squares_cubes',
    `∛${cube} = ?`,
    n,
    `Strip last 3 digits; unit digit of ${cube} points directly to ${n}`
  );
}

const PCT_POOL = {
  normal: [
    { label: '10%', num: 1, den: 10 },
    { label: '20%', num: 1, den: 5 },
    { label: '25%', num: 1, den: 4 },
    { label: '50%', num: 1, den: 2 },
    { label: '12.5%', num: 1, den: 8 },
    { label: '16.67%', num: 1, den: 6 },
    { label: '33.33%', num: 1, den: 3 },
    { label: '40%', num: 2, den: 5 },
    { label: '75%', num: 3, den: 4 },
  ],
  exam: [
    { label: '12.5%', num: 1, den: 8 },
    { label: '14.28%', num: 1, den: 7 },
    { label: '16.67%', num: 1, den: 6 },
    { label: '25%', num: 1, den: 4 },
    { label: '37.5%', num: 3, den: 8 },
    { label: '62.5%', num: 5, den: 8 },
    { label: '83.33%', num: 5, den: 6 },
    { label: '87.5%', num: 7, den: 8 },
    { label: '11.11%', num: 1, den: 9 },
    { label: '9.09%', num: 1, den: 11 },
    { label: '8.33%', num: 1, den: 12 },
  ],
  pro: [
    { label: '14.28%', num: 1, den: 7 },
    { label: '28.57%', num: 2, den: 7 },
    { label: '42.85%', num: 3, den: 7 },
    { label: '37.5%', num: 3, den: 8 },
    { label: '62.5%', num: 5, den: 8 },
    { label: '87.5%', num: 7, den: 8 },
    { label: '22.22%', num: 2, den: 9 },
    { label: '44.44%', num: 4, den: 9 },
    { label: '6.25%', num: 1, den: 16 },
    { label: '56.25%', num: 9, den: 16 },
    { label: '6.67%', num: 1, den: 15 },
    { label: '35%', num: 7, den: 20 },
  ],
};

function generatePercentages(difficulty) {
  const pool = PCT_POOL[difficulty] || PCT_POOL.exam;
  const frac = pickRandom(pool);

  const [minK, maxK] =
    difficulty === 'normal'
      ? [6, 30]
      : difficulty === 'exam'
        ? [10, 60]
        : [12, 90];

  // Prefer round multiples of 5 or 10 frequently for exam-authentic prompts (e.g. 12.5% of 640)
  const rawK = randInt(minK, maxK);
  const k = randInt(1, 3) <= 2 ? Math.max(2, Math.round(rawK / 5) * 5) : rawK;
  const base = frac.den * k;
  const answer = frac.num * k;

  return makeItem(
    'percentages',
    `${frac.label} of ${base} = ?`,
    answer,
    `${frac.label} = ${frac.num}/${frac.den} → ${frac.num} × ${k} = ${answer}`
  );
}

function generateTablesMult(difficulty) {
  const variant = randInt(1, 4);

  if (variant === 1) {
    const [minA, maxA] =
      difficulty === 'normal'
        ? [12, 19]
        : difficulty === 'exam'
          ? [12, 25]
          : [14, 29];
    const [minB, maxB] = difficulty === 'pro' ? [6, 14] : [4, 9];
    const a = randInt(minA, maxA);
    const b = randInt(minB, maxB);
    const ans = a * b;
    const tens = Math.floor(a / 10) * 10;
    const units = a % 10;
    return makeItem(
      'tables_mult',
      `${a} × ${b} = ?`,
      ans,
      `Split ${a}: (${tens}×${b}) + (${units}×${b}) = ${tens * b} + ${units * b} = ${ans}`
    );
  }

  if (variant === 2) {
    // Quick ×11 or ×15 trick
    if (randInt(0, 1) === 0) {
      const a = randInt(difficulty === 'normal' ? 21 : 32, 98);
      const ans = a * 11;
      return makeItem(
        'tables_mult',
        `${a} × 11 = ?`,
        ans,
        `×11 trick: ${a}0 + ${a} = ${ans}`
      );
    }
    const half = randInt(difficulty === 'normal' ? 8 : 14, difficulty === 'pro' ? 68 : 42);
    const a = half * 2;
    const ans = a * 15;
    return makeItem(
      'tables_mult',
      `${a} × 15 = ?`,
      ans,
      `×15 trick: (${a} + half ${half}) × 10 = ${a + half} × 10 = ${ans}`
    );
  }

  if (variant === 3) {
    // Quick ×25 or ×125 or ×5 trick
    if (difficulty === 'pro' && randInt(0, 1) === 0) {
      const k = randInt(6, 28);
      const a = k * 8;
      const ans = a * 125;
      return makeItem(
        'tables_mult',
        `${a} × 125 = ?`,
        ans,
        `×125 trick: (${a} ÷ 8) × 1000 = ${k} × 1000 = ${ans}`
      );
    }
    const k = randInt(difficulty === 'normal' ? 4 : 8, difficulty === 'pro' ? 48 : 28);
    const a = k * 4;
    const ans = a * 25;
    return makeItem(
      'tables_mult',
      `${a} × 25 = ?`,
      ans,
      `×25 trick: (${a} ÷ 4) × 100 = ${k} × 100 = ${ans}`
    );
  }

  // Symmetric (m - d)(m + d) or close 2-digit product
  const base =
    difficulty === 'normal'
      ? pickRandom([20, 30, 40])
      : difficulty === 'exam'
        ? pickRandom([30, 40, 50, 60])
        : pickRandom([40, 50, 60, 70, 80]);
  const d = randInt(1, difficulty === 'normal' ? 3 : 6);
  const a = base - d;
  const b = base + d;
  const ans = a * b;
  return makeItem(
    'tables_mult',
    `${a} × ${b} = ?`,
    ans,
    `(a−b)(a+b): ${base}² − ${d}² = ${base * base} − ${d * d} = ${ans}`
  );
}

function generateBodmas(difficulty) {
  if (difficulty === 'normal' || randInt(1, 3) === 1) {
    const b = randInt(3, difficulty === 'normal' ? 9 : 14);
    const q = randInt(3, difficulty === 'normal' ? 12 : 18);
    const a = b * q;
    const c = randInt(2, difficulty === 'normal' ? 8 : 12);
    const prod = q * c;
    const d = randInt(8, 35);
    const e = randInt(3, Math.min(28, prod + d - 2));
    const ans = prod + d - e;
    return makeItem(
      'bodmas',
      `${a} ÷ ${b} × ${c} + ${d} − ${e} = ?`,
      ans,
      `BODMAS: (${a}÷${b})=${q} → ${q}×${c}=${prod} → ${prod}+${d}−${e} = ${ans}`
    );
  }

  if (randInt(0, 1) === 0) {
    const a = randInt(11, difficulty === 'pro' ? 26 : 19);
    const b = randInt(4, difficulty === 'pro' ? 14 : 11);
    const d = randInt(3, 12);
    const q = randInt(2, Math.max(3, Math.floor((a * b - 5) / 2)));
    const boundedQ = Math.min(q, 18);
    const c = d * boundedQ;
    const add = randInt(5, 30);
    const ans = a * b - boundedQ + add;
    return makeItem(
      'bodmas',
      `${a} × ${b} − ${c} ÷ ${d} + ${add} = ?`,
      ans,
      `Divide & Multiply first: ${a * b} − ${boundedQ} + ${add} = ${ans}`
    );
  }

  const p = randInt(6, difficulty === 'pro' ? 18 : 13);
  const b = randInt(3, 9);
  const q = randInt(3, 14);
  const a = b * q;
  const sub = randInt(4, 24);
  const ans = p * p + q - sub;
  return makeItem(
    'bodmas',
    `${p}² + ${a} ÷ ${b} − ${sub} = ?`,
    ans,
    `Power & Division first: ${p * p} + ${q} − ${sub} = ${ans}`
  );
}

function jitterDecimal(n) {
  const offsets = [-0.08, -0.04, -0.03, -0.02, -0.01, 0.01, 0.02, 0.03, 0.04, 0.08];
  const d = pickRandom(offsets);
  return Number((n + d).toFixed(2));
}

function generateApproximation(difficulty) {
  const pattern = randInt(1, 3);

  if (pattern === 1) {
    const a = randInt(difficulty === 'normal' ? 12 : 16, difficulty === 'pro' ? 44 : 29);
    const b = randInt(6, difficulty === 'pro' ? 19 : 14);
    const c = randInt(10, 65);
    const ans = a * b + c;
    const da = jitterDecimal(a);
    const db = jitterDecimal(b);
    const dc = jitterDecimal(c);
    return makeItem(
      'approximation',
      `${da} × ${db} + ${dc} ≈ ?`,
      ans,
      `Round to nearest integer: ${a} × ${b} + ${c} = ${a * b} + ${c} = ${ans}`
    );
  }

  if (pattern === 2) {
    const b = randInt(4, difficulty === 'normal' ? 9 : 14);
    const q = randInt(5, difficulty === 'pro' ? 24 : 16);
    const a = b * q;
    const c = randInt(10, 45);
    const mult = randInt(3, 8);
    const ans = q * mult + c;
    const da = jitterDecimal(a);
    const db = jitterDecimal(b);
    const dc = jitterDecimal(c);
    return makeItem(
      'approximation',
      `${da} ÷ ${db} × ${mult} + ${dc} ≈ ?`,
      ans,
      `Round cleanly: (${a} ÷ ${b}) × ${mult} + ${c} = ${q * mult} + ${c} = ${ans}`
    );
  }

  // √(k² ± small) + a × b ≈ ?
  const k = randInt(difficulty === 'normal' ? 12 : 16, difficulty === 'pro' ? 35 : 26);
  const nearSq = Number((k * k + pickRandom([-0.15, -0.08, 0.12, 0.18])).toFixed(2));
  const a = randInt(8, difficulty === 'pro' ? 24 : 16);
  const b = randInt(4, 12);
  const ans = k + a * b;
  return makeItem(
    'approximation',
    `√${nearSq} + ${jitterDecimal(a)} × ${jitterDecimal(b)} ≈ ?`,
    ans,
    `√${nearSq} ≈ ${k}, then ${k} + (${a} × ${b}) = ${k} + ${a * b} = ${ans}`
  );
}

const CATEGORY_ROTATION = [
  'squares_cubes',
  'percentages',
  'tables_mult',
  'bodmas',
  'approximation',
];

export function generateSpeedMathsQuestion({
  mode = 'mixed',
  difficulty = 'exam',
  index = 0,
} = {}) {
  const chosenMode =
    mode === 'mixed'
      ? CATEGORY_ROTATION[index % CATEGORY_ROTATION.length]
      : mode;

  switch (chosenMode) {
    case 'squares_cubes':
      return generateSquaresCubes(difficulty);
    case 'percentages':
      return generatePercentages(difficulty);
    case 'tables_mult':
      return generateTablesMult(difficulty);
    case 'bodmas':
      return generateBodmas(difficulty);
    case 'approximation':
      return generateApproximation(difficulty);
    default:
      return generateBodmas(difficulty);
  }
}

export function generateSpeedMathsBatch({
  mode = 'mixed',
  difficulty = 'exam',
  count = 15,
  startIndex = 0,
} = {}) {
  const items = [];
  for (let i = 0; i < count; i += 1) {
    items.push(
      generateSpeedMathsQuestion({
        mode,
        difficulty,
        index: startIndex + i,
      })
    );
  }
  return items;
}
