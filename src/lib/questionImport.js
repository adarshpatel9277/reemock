export const CSV_TEMPLATE_HEADERS = [
  'section_name',
  'chapter_name',
  'topic_name',
  'question_en',
  'question_hi',
  'option_a_en',
  'option_b_en',
  'option_c_en',
  'option_d_en',
  'option_a_hi',
  'option_b_hi',
  'option_c_hi',
  'option_d_hi',
  'correct_option',
  'explanation_en',
  'explanation_hi',
  'video_solution_url',
];

const CORRECT_OPTION_MAP = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  '0': 0,
  '1': 1,
  '2': 2,
  '3': 3,
};

export function parseCorrectOption(value) {
  if (value === null || value === undefined) return -1;
  const key = String(value).trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(CORRECT_OPTION_MAP, key)) {
    return -1;
  }
  return CORRECT_OPTION_MAP[key];
}

function cleanOptionalText(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
}

export function normalizeJsonQuestions(parsed) {
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('JSON must be a non-empty array of questions.');
  }

  return parsed.map((q, idx) => {
    const correctIndex = parseCorrectOption(q?.correct_option);
    if (
      !q?.question_en ||
      !Array.isArray(q.options_en) ||
      q.options_en.length !== 4 ||
      q.options_en.some((opt) => !String(opt ?? '').trim()) ||
      correctIndex < 0 ||
      correctIndex > 3
    ) {
      throw new Error(
        `Invalid question at index ${idx}: needs question_en, 4 non-empty options_en, and correct_option (0..3 or A..D).`
      );
    }

    const orderNum = Number(q.question_order);

    return {
      section_name: String(q.section_name || 'General').trim() || 'General',
      chapter_name: cleanOptionalText(q.chapter_name),
      topic_name: cleanOptionalText(q.topic_name),
      question_order:
        Number.isFinite(orderNum) && orderNum > 0 ? orderNum : idx + 1,
      question_en: String(q.question_en).trim(),
      question_hi: cleanOptionalText(q.question_hi),
      options_en: q.options_en.map((o) => String(o).trim()),
      options_hi:
        Array.isArray(q.options_hi) && q.options_hi.length === 4
          ? q.options_hi.map((o) => String(o ?? '').trim())
          : null,
      correct_option: correctIndex,
      explanation_en: cleanOptionalText(q.explanation_en),
      explanation_hi: cleanOptionalText(q.explanation_hi),
      image_url: cleanOptionalText(q.image_url),
      video_solution_url: cleanOptionalText(q.video_solution_url),
    };
  });
}

export function normalizeSheetRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Spreadsheet contains no data rows.');
  }

  const nonEmptyRows = rows.filter((row) =>
    Object.values(row || {}).some((v) => String(v ?? '').trim() !== '')
  );

  if (nonEmptyRows.length === 0) {
    throw new Error('Spreadsheet contains no question rows.');
  }

  return nonEmptyRows.map((raw, idx) => {
    const rowNumber = idx + 2;
    const questionEn = String(raw.question_en ?? '').trim();
    const optionsEn = [
      String(raw.option_a_en ?? '').trim(),
      String(raw.option_b_en ?? '').trim(),
      String(raw.option_c_en ?? '').trim(),
      String(raw.option_d_en ?? '').trim(),
    ];

    if (!questionEn || optionsEn.some((o) => !o)) {
      throw new Error(
        `Row ${rowNumber}: requires question_en and all four option_a_en..option_d_en columns.`
      );
    }

    const correctIndex = parseCorrectOption(raw.correct_option);
    if (correctIndex < 0 || correctIndex > 3) {
      throw new Error(
        `Row ${rowNumber}: invalid correct_option "${raw.correct_option ?? ''}" (use A/B/C/D or 0/1/2/3).`
      );
    }

    const rawOptionsHi = [
      String(raw.option_a_hi ?? '').trim(),
      String(raw.option_b_hi ?? '').trim(),
      String(raw.option_c_hi ?? '').trim(),
      String(raw.option_d_hi ?? '').trim(),
    ];
    const hasHindiOptions = rawOptionsHi.some(Boolean);
    const orderNum = Number(raw.question_order);

    return {
      section_name: String(raw.section_name ?? 'General').trim() || 'General',
      chapter_name: cleanOptionalText(raw.chapter_name),
      topic_name: cleanOptionalText(raw.topic_name),
      question_order:
        Number.isFinite(orderNum) && orderNum > 0 ? orderNum : idx + 1,
      question_en: questionEn,
      question_hi: cleanOptionalText(raw.question_hi),
      options_en: optionsEn,
      options_hi: hasHindiOptions ? rawOptionsHi : null,
      correct_option: correctIndex,
      explanation_en: cleanOptionalText(raw.explanation_en),
      explanation_hi: cleanOptionalText(raw.explanation_hi),
      image_url: cleanOptionalText(raw.image_url),
      video_solution_url: cleanOptionalText(raw.video_solution_url),
    };
  });
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSampleCsvContent() {
  const sampleRow = {
    section_name: 'Quantitative Aptitude',
    chapter_name: 'Percentage',
    topic_name: 'Basic Percentage',
    question_en: 'If 25% of a number is 75, what is 40% of that number?',
    question_hi:
      'यदि किसी संख्या का 25% मान 75 है, तो उस संख्या का 40% क्या होगा?',
    option_a_en: '100',
    option_b_en: '120',
    option_c_en: '140',
    option_d_en: '150',
    option_a_hi: '100',
    option_b_hi: '120',
    option_c_hi: '140',
    option_d_hi: '150',
    correct_option: 'B',
    explanation_en: 'Number = 75 * 4 = 300. 40% of 300 = 120.',
    explanation_hi: 'संख्या = 75 * 4 = 300। 300 का 40% = 120।',
    video_solution_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  };

  const headerLine = CSV_TEMPLATE_HEADERS.map(escapeCsvCell).join(',');
  const dataLine = CSV_TEMPLATE_HEADERS.map((key) =>
    escapeCsvCell(sampleRow[key])
  ).join(',');

  // UTF-8 BOM ensures Excel renders Hindi Devanagari characters properly.
  return `\uFEFF${headerLine}\r\n${dataLine}\r\n`;
}
