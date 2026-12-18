#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createCliSupabase, normalizeTextKey } from './supabase-cli.mjs';

const PAGE_SIZE = 1000;

async function fetchAllRows(db, table, selectCols) {
  const rows = [];
  let from = 0;
  while (true) {
    const { data, error } = await db
      .from(table)
      .select(selectCols)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Failed reading ${table} [${from}..${from + PAGE_SIZE - 1}]: ${error.message}`);
    }
    if (!data || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return rows;
}

const SUBJECT_TOKEN_RULES = [
  {
    match: ['hindi'],
    needles: ['hindi'],
  },
  {
    match: ['english'],
    needles: ['english'],
  },
  {
    match: ['reasoning', 'mental aptitude', 'iq', 'intelligence'],
    needles: ['reasoning', 'intelligence', 'puzzle', 'mental aptitude', 'iq'],
  },
  {
    match: ['quantitative', 'mathematics', 'maths', 'numerical', 'elementary math', 'arithmetic'],
    needles: ['quantitative', 'quant', 'math', 'numerical', 'arithmetic', 'algebra', 'calculus', 'geometry', 'trigonometry', 'di'],
  },
  {
    match: ['computer', 'information technology', 'it'],
    needles: ['computer', 'software', 'database', 'operating system', 'network'],
  },
  {
    match: ['physics'],
    needles: ['physics', 'mechanics', 'optics', 'quantum'],
  },
  {
    match: ['chemistry'],
    needles: ['chemistry', 'organic', 'inorganic'],
  },
  {
    match: ['biology', 'botany', 'zoology'],
    needles: ['biology', 'botany', 'zoology'],
  },
  {
    match: ['general science', 'science'],
    needles: ['general science', 'science', 'physics', 'chemistry', 'biology'],
  },
  {
    match: ['economy', 'economics', 'banking', 'financial'],
    needles: ['economy', 'economics', 'banking', 'financial', 'commerce'],
  },
  {
    match: ['polity', 'constitution', 'law', 'mool vidhi', 'civics'],
    needles: ['polity', 'constitution', 'law', 'civics', 'governance'],
  },
  {
    match: ['history'],
    needles: ['history'],
  },
  {
    match: ['geography', 'environment', 'ecology'],
    needles: ['geography', 'environment', 'ecology'],
  },
  {
    match: ['up special', 'uttar pradesh', 'up gk'],
    needles: ['up special', 'up gk', 'uttar pradesh'],
  },
  {
    match: ['child development', 'pedagogy', 'cdp', 'teaching'],
    needles: ['pedagogy', 'child development', 'cdp', 'teaching'],
  },
  {
    match: ['general knowledge', 'general awareness', 'general studies', 'gk', 'ga', 'gs', 'current affairs', 'static gk'],
    needles: ['general knowledge', 'general awareness', 'general studies', 'static gk', 'current affairs', 'gk', 'up gk', 'history', 'geography', 'polity', 'economy'],
  },
];

function buildNeedleSet(subjectName) {
  const norm = normalizeTextKey(subjectName);
  const needles = new Set([norm]);
  for (const rule of SUBJECT_TOKEN_RULES) {
    if (rule.match.some((m) => norm.includes(m))) {
      for (const n of rule.needles) needles.add(n);
    }
  }
  return Array.from(needles);
}

function questionMatchesExamSubject(q, subjectName) {
  const sec = normalizeTextKey(q.section_name);
  const sub = normalizeTextKey(q.subject);
  const ch = normalizeTextKey(q.chapter_name);
  const normTarget = normalizeTextKey(subjectName);

  if (sec === normTarget || sub === normTarget) return true;
  // Combine distinct subject tokens split by /, &, or comma (e.g. "Law / Constitution & GK")
  const parts = normTarget
    .split(/[/&,]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
  if (parts.some((p) => p === sec || p === sub)) return true;

  const needles = buildNeedleSet(subjectName);
  return needles.some((needle) => {
    if (needle.length <= 2) {
      const re = new RegExp(`\\b${needle}\\b`);
      return re.test(sec) || re.test(sub);
    }
    return sec.includes(needle) || sub.includes(needle) || ch.includes(needle);
  });
}

function mockMatchesExamSubject(mock, subject) {
  if (mock.exam_subject_id && mock.exam_subject_id === subject.id) return true;
  if (mock.test_type !== 'sectional' && mock.test_type !== 'topic') return false;
  const hay = normalizeTextKey(`${mock.subject_name || ''} ${mock.title || ''}`);
  const normTarget = normalizeTextKey(subject.name);
  if (hay.includes(normTarget)) return true;
  const parts = normTarget
    .split(/[/&,]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 3);
  return parts.some((p) => hay.includes(p));
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function mdCell(val) {
  return String(val ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

async function main() {
  const db = createCliSupabase();

  console.log('Querying live Supabase tables (read-only, paginated by 1,000 rows)...');

  const [
    categories,
    exams,
    examSubjects,
    questions,
    examMappings,
    mockTests,
    mockTestQuestions,
    uniCourses,
    uniSemesters,
    uniSubjects,
    uniTheory,
  ] = await Promise.all([
    fetchAllRows(db, 'exam_categories', 'id, name, slug, display_order'),
    fetchAllRows(db, 'exams', 'id, category_id, name, slug, is_active'),
    fetchAllRows(db, 'exam_subjects', 'id, exam_id, name, slug, sort_order'),
    fetchAllRows(
      db,
      'questions',
      'id, test_id, section_name, subject, chapter_name, question_en, question_hi, status, is_pyq'
    ),
    fetchAllRows(db, 'question_exam_map', 'id, question_id, exam_id'),
    fetchAllRows(
      db,
      'mock_tests',
      'id, exam_id, exam_subject_id, university_subject_id, title, test_type, subject_name, is_published'
    ),
    fetchAllRows(db, 'mock_test_questions', 'id, test_id, question_id'),
    fetchAllRows(db, 'university_courses', 'id, name, slug, short_code, sort_order, is_active'),
    fetchAllRows(db, 'university_semesters', 'id, course_id, semester_number, exam_mode, title'),
    fetchAllRows(db, 'university_subjects', 'id, semester_id, name, slug, sort_order'),
    fetchAllRows(db, 'university_theory_questions', 'id, university_subject_id'),
  ]);

  const qById = new Map(questions.map((q) => [q.id, q]));
  const catById = new Map(categories.map((c) => [c.id, c]));
  const examById = new Map(exams.map((e) => [e.id, e]));
  const publishedMocks = mockTests.filter((m) => m.is_published === true);
  const compPublishedMocks = publishedMocks.filter((m) => !m.university_subject_id && m.exam_id);
  const uniPublishedMocks = publishedMocks.filter((m) => Boolean(m.university_subject_id));
  const fullMocksCount = compPublishedMocks.filter((m) => m.test_type === 'full_mock').length;
  const sectionalMocksCount = compPublishedMocks.filter((m) => m.test_type === 'sectional').length;
  const topicMocksCount = compPublishedMocks.filter((m) => m.test_type === 'topic').length;
  const pyqMocksCount = compPublishedMocks.filter((m) => m.test_type === 'pyq_mock').length;

  // Map mock_test.id -> Set(question_id) from BOTH mock_test_questions and direct questions.test_id
  const qIdsByTestId = new Map();
  const addTestQ = (testId, qId) => {
    if (!testId || !qId) return;
    if (!qIdsByTestId.has(testId)) qIdsByTestId.set(testId, new Set());
    qIdsByTestId.get(testId).add(qId);
  };
  for (const link of mockTestQuestions) addTestQ(link.test_id, link.question_id);
  for (const q of questions) {
    if (q.test_id) addTestQ(q.test_id, q.id);
  }

  // Bilingual & duplicate checks
  let publishedQCount = 0;
  let bilingualQCount = 0;
  let pyqQCount = 0;
  let uniCorePoolCount = 0;
  const enTextFreq = new Map();
  for (const q of questions) {
    if (q.status === 'published') publishedQCount += 1;
    if (String(q.question_en || '').trim() && String(q.question_hi || '').trim()) {
      bilingualQCount += 1;
    }
    if (q.is_pyq) pyqQCount += 1;
    if (normalizeTextKey(q.section_name).includes('university nep-2020')) {
      uniCorePoolCount += 1;
    }
    const key = normalizeTextKey(q.question_en);
    if (key) {
      enTextFreq.set(key, (enTextFreq.get(key) || 0) + 1);
    }
  }
  let duplicateExtraRows = 0;
  let duplicateGroups = 0;
  for (const count of enTextFreq.values()) {
    if (count > 1) {
      duplicateGroups += 1;
      duplicateExtraRows += count - 1;
    }
  }

  // Question IDs mapped to each exam (question_exam_map UNION published competitive mock tests)
  const mappedQIdsByExam = new Map();
  const mappingRowCountByExam = new Map();
  const allMappedQuestionIds = new Set();

  for (const m of examMappings) {
    if (!m.exam_id || !m.question_id) continue;
    if (!mappedQIdsByExam.has(m.exam_id)) mappedQIdsByExam.set(m.exam_id, new Set());
    mappedQIdsByExam.get(m.exam_id).add(m.question_id);
    mappingRowCountByExam.set(m.exam_id, (mappingRowCountByExam.get(m.exam_id) || 0) + 1);
    allMappedQuestionIds.add(m.question_id);
  }
  for (const mock of compPublishedMocks) {
    const qSet = qIdsByTestId.get(mock.id);
    if (!qSet) continue;
    if (!mappedQIdsByExam.has(mock.exam_id)) mappedQIdsByExam.set(mock.exam_id, new Set());
    const examSet = mappedQIdsByExam.get(mock.exam_id);
    for (const qId of qSet) {
      examSet.add(qId);
      allMappedQuestionIds.add(qId);
    }
  }
  const unmappedQuestionsCount = questions.filter((q) => !allMappedQuestionIds.has(q.id)).length;

  // Competitive category breakdown
  const sortedCategories = [...categories].sort(
    (a, b) => Number(a.display_order || 0) - Number(b.display_order || 0)
  );
  const categoryStats = sortedCategories.map((cat) => {
    const catExams = exams.filter((e) => e.category_id === cat.id);
    const uniqueQs = new Set();
    let totalMappings = 0;
    let liveMocks = 0;
    for (const exam of catExams) {
      const qSet = mappedQIdsByExam.get(exam.id);
      if (qSet) {
        for (const qId of qSet) uniqueQs.add(qId);
      }
      totalMappings += mappingRowCountByExam.get(exam.id) || 0;
      liveMocks += compPublishedMocks.filter((m) => m.exam_id === exam.id).length;
    }
    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      examCount: catExams.length,
      uniqueQuestions: uniqueQs.size,
      totalMappings,
      liveMocks,
    };
  });

  // Competitive Exam & Subject rows
  const subjectsByExamId = new Map();
  for (const s of examSubjects) {
    if (!subjectsByExamId.has(s.exam_id)) subjectsByExamId.set(s.exam_id, []);
    subjectsByExamId.get(s.exam_id).push(s);
  }
  for (const list of subjectsByExamId.values()) {
    list.sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  }

  const competitiveRows = [];
  for (const cat of sortedCategories) {
    const catExams = exams
      .filter((e) => e.category_id === cat.id)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));

    for (const exam of catExams) {
      const examQIds = mappedQIdsByExam.get(exam.id) || new Set();
      const examQs = [];
      for (const qId of examQIds) {
        const q = qById.get(qId);
        if (q) examQs.push(q);
      }
      const examMocks = compPublishedMocks.filter((m) => m.exam_id === exam.id);
      const subjs = subjectsByExamId.get(exam.id) || [];

      for (const subj of subjs) {
        const matchedQIds = new Set();
        const subjMocks = examMocks.filter((m) => mockMatchesExamSubject(m, subj));

        for (const m of subjMocks) {
          const mQSet = qIdsByTestId.get(m.id);
          if (mQSet) {
            for (const qId of mQSet) matchedQIds.add(qId);
          }
        }
        for (const q of examQs) {
          if (questionMatchesExamSubject(q, subj.name)) {
            matchedQIds.add(q.id);
          }
        }

        competitiveRows.push({
          type: 'competitive',
          categoryOrCourse: cat.name,
          examOrSemester: exam.name,
          subject: subj.name,
          questionCount: matchedQIds.size,
          liveMockCount: subjMocks.length,
        });
      }
    }
  }

  // University (NEP-2020) rows
  const theoryByUniSubj = new Map();
  for (const tq of uniTheory) {
    if (!tq.university_subject_id) continue;
    theoryByUniSubj.set(
      tq.university_subject_id,
      (theoryByUniSubj.get(tq.university_subject_id) || 0) + 1
    );
  }

  const uniMocksBySubj = new Map();
  for (const m of uniPublishedMocks) {
    if (!uniMocksBySubj.has(m.university_subject_id)) {
      uniMocksBySubj.set(m.university_subject_id, []);
    }
    uniMocksBySubj.get(m.university_subject_id).push(m);
  }

  const universityRows = [];
  const sortedCourses = [...uniCourses].sort(
    (a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)
  );
  for (const course of sortedCourses) {
    const sems = uniSemesters
      .filter((s) => s.course_id === course.id)
      .sort((a, b) => Number(a.semester_number || 0) - Number(b.semester_number || 0));

    for (const sem of sems) {
      const subjs = uniSubjects
        .filter((s) => s.semester_id === sem.id)
        .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));

      for (const subj of subjs) {
        const sMocks = uniMocksBySubj.get(subj.id) || [];
        const qSet = new Set();
        for (const m of sMocks) {
          const mQSet = qIdsByTestId.get(m.id);
          if (mQSet) {
            for (const qId of mQSet) qSet.add(qId);
          }
        }
        const theoryCount = theoryByUniSubj.get(subj.id) || 0;
        universityRows.push({
          type: 'university',
          categoryOrCourse: course.short_code || course.name,
          examOrSemester: `Semester ${sem.semester_number} (${sem.exam_mode || (sem.semester_number % 2 === 0 ? 'mcq' : 'theory')})`,
          subject: subj.name,
          questionCount: qSet.size + theoryCount,
          liveMockCount: sMocks.length,
        });
      }
    }
  }

  // Top 15 richest subjects & low count (< 50 Qs)
  const allRows = [...competitiveRows, ...universityRows];
  const top15Comp = [...competitiveRows]
    .sort((a, b) => b.questionCount - a.questionCount)
    .slice(0, 15);
  const lowCompRows = competitiveRows
    .filter((r) => r.questionCount < 50)
    .sort((a, b) => a.questionCount - b.questionCount);
  const lowUniRows = universityRows
    .filter((r) => r.questionCount < 50)
    .sort((a, b) => a.questionCount - b.questionCount);

  const now = new Date();
  const istTime = now.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'medium',
  });

  // Build Markdown report
  const mdLines = [
    '# ReeMock Question Bank Inventory',
    '',
    `Generated: \`${now.toISOString()}\` (${istTime} IST)`,
    '',
    '> Read-only paginated audit of live Supabase tables (`range(from, to)` in batches of 1,000 rows). No database rows were modified.',
    '',
    '## Executive Summary',
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    `| Total Unique Questions (\`questions\`) | ${formatNum(questions.length)} |`,
    `| Published Questions (\`status = 'published'\`) | ${formatNum(publishedQCount)} |`,
    `| Total Cross-Exam Mappings (\`question_exam_map\`) | ${formatNum(examMappings.length)} |`,
    `| Total Live Mock Tests (\`is_published = true\`) | ${formatNum(publishedMocks.length)} |`,
    `| — Competitive Full-Length Mocks | ${formatNum(fullMocksCount)} |`,
    `| — Competitive Sectional Mocks | ${formatNum(sectionalMocksCount)} |`,
    `| — Competitive Topic Mocks | ${formatNum(topicMocksCount)} |`,
    `| — Competitive PYQ Mocks | ${formatNum(pyqMocksCount)} |`,
    `| — University Live Mocks | ${formatNum(uniPublishedMocks.length)} |`,
    `| Total Question-to-Mock Links (\`mock_test_questions\`) | ${formatNum(mockTestQuestions.length)} |`,
    `| Total Bilingual Questions (EN + HI non-empty) | ${formatNum(bilingualQCount)} (${((bilingualQCount / Math.max(1, questions.length)) * 100).toFixed(1)}%) |`,
    `| PYQ-Flagged Questions (\`is_pyq = true\`) | ${formatNum(pyqQCount)} |`,
    `| Shared \`University NEP-2020 Core\` Pool Questions | ${formatNum(uniCorePoolCount)} |`,
    `| Unmapped Questions (no \`question_exam_map\` or competitive mock) | ${formatNum(unmappedQuestionsCount)} |`,
    `| Duplicate Normalized \`question_en\` Texts | ${formatNum(duplicateExtraRows)} extra rows (${formatNum(duplicateGroups)} groups) |`,
    `| University Theory Q&A (\`university_theory_questions\`) | ${formatNum(uniTheory.length)} |`,
    '',
    '## Breakdown by Competitive Exam Category',
    '',
    '| Category | Exams | Unique Questions | Total Mappings | Live Mocks |',
    '| :--- | ---: | ---: | ---: | ---: |',
    ...categoryStats.map(
      (c) =>
        `| ${mdCell(c.name)} | ${c.examCount} | ${formatNum(c.uniqueQuestions)} | ${formatNum(c.totalMappings)} | ${formatNum(c.liveMocks)} |`
    ),
    '',
    '_Note: Legacy categories with `0` exams (if listed above) are hidden in the live `/exams` UI. `Unique Questions` counts distinct `question_id`s mapped via `question_exam_map` or linked inside published competitive mocks for that category._',
    '',
    '## Top 15 Richest Subjects (Competitive)',
    '',
    '| Rank | Category | Exam | Subject | Questions Count | Live Mocks Count |',
    '| ---: | :--- | :--- | :--- | ---: | ---: |',
    ...top15Comp.map(
      (r, i) =>
        `| ${i + 1} | ${mdCell(r.categoryOrCourse)} | ${mdCell(r.examOrSemester)} | ${mdCell(r.subject)} | ${formatNum(r.questionCount)} | ${formatNum(r.liveMockCount)} |`
    ),
    '',
    `## Subjects Needing More Questions (< 50 Qs)`,
    '',
    `### Competitive Exam Subjects (< 50 Qs): ${lowCompRows.length}`,
    '',
  ];

  if (lowCompRows.length > 0) {
    mdLines.push(
      '| Category | Exam | Subject | Questions Count | Live Mocks Count |',
      '| :--- | :--- | :--- | ---: | ---: |',
      ...lowCompRows.map(
        (r) =>
          `| ${mdCell(r.categoryOrCourse)} | ${mdCell(r.examOrSemester)} | ${mdCell(r.subject)} | ${formatNum(r.questionCount)} | ${formatNum(r.liveMockCount)} |`
      )
    );
  } else {
    mdLines.push('All competitive exam subjects currently have 50+ mapped/matched questions.');
  }

  mdLines.push(
    '',
    `### University Subjects (< 50 Qs): ${lowUniRows.length} of ${universityRows.length}`,
    '',
    lowUniRows.length > 0
      ? `_Summary: ${lowUniRows.length} university subjects currently have fewer than 50 directly attached questions (see full breakdown table below)._`
      : 'All university subjects have 50+ directly attached questions.',
    '',
    '## Breakdown by Specific Exam & Subject',
    '',
    '_Methodology: `Questions Count` counts unique questions mapped to the exam (via `question_exam_map` or its published mocks) that match the subject by `section_name`/`subject`/`chapter_name` aliases or belong to a matched sectional/topic mock. Because some exams share questions across broad subject names (e.g. GK/GS/Polity), per-subject counts can overlap._',
    '',
    '| Category | Exam | Subject | Questions Count | Live Mocks Count |',
    '| :--- | :--- | :--- | ---: | ---: |',
    ...competitiveRows.map(
      (r) =>
        `| ${mdCell(r.categoryOrCourse)} | ${mdCell(r.examOrSemester)} | ${mdCell(r.subject)} | ${formatNum(r.questionCount)} | ${formatNum(r.liveMockCount)} |`
    ),
    '',
    '## Breakdown by University (NEP-2020)',
    '',
    '_Methodology: `Questions Count` counts unique questions linked directly to published mocks with `mock_tests.university_subject_id` matching that subject plus any `university_theory_questions` rows._',
    '',
    '| Course | Semester | Subject | Questions Count | Live Mocks Count |',
    '| :--- | :--- | :--- | ---: | ---: |',
    ...universityRows.map(
      (r) =>
        `| ${mdCell(r.categoryOrCourse)} | ${mdCell(r.examOrSemester)} | ${mdCell(r.subject)} | ${formatNum(r.questionCount)} | ${formatNum(r.liveMockCount)} |`
    ),
    ''
  );

  // Build CSV
  const csvLines = [
    'type,category_or_course,exam_or_semester,subject,question_count,live_mock_count',
    ...allRows.map((r) =>
      [
        r.type,
        r.categoryOrCourse,
        r.examOrSemester,
        r.subject,
        r.questionCount,
        r.liveMockCount,
      ]
        .map(csvCell)
        .join(',')
    ),
    '',
  ];

  const mdPath = path.resolve(process.cwd(), 'QUESTION_BANK_INVENTORY.md');
  const csvPath = path.resolve(process.cwd(), 'question_bank_inventory.csv');
  fs.writeFileSync(mdPath, mdLines.join('\n'), 'utf8');
  fs.writeFileSync(csvPath, csvLines.join('\n'), 'utf8');

  console.log('\n=== QUESTION BANK INVENTORY SUMMARY ===');
  console.log(`Total Unique Questions : ${formatNum(questions.length)} (${formatNum(bilingualQCount)} bilingual)`);
  console.log(`Cross-Exam Mappings    : ${formatNum(examMappings.length)}`);
  console.log(`Live Mock Tests        : ${formatNum(publishedMocks.length)} (${formatNum(compPublishedMocks.length)} competitive, ${formatNum(uniPublishedMocks.length)} university)`);
  console.log(`Mock-Question Links    : ${formatNum(mockTestQuestions.length)}`);
  console.log(`Duplicate EN Rows      : ${formatNum(duplicateExtraRows)} extra (${formatNum(duplicateGroups)} groups)`);
  console.log(`University Core Pool   : ${formatNum(uniCorePoolCount)} questions`);
  console.log(`Low-Count Comp Subjects: ${lowCompRows.length} / ${competitiveRows.length}`);
  console.log(`Low-Count Uni Subjects : ${lowUniRows.length} / ${universityRows.length}`);
  console.log('\nTop Categories (Unique Questions / Mappings / Live Mocks):');
  for (const c of [...categoryStats].filter((x) => x.examCount > 0).sort((a, b) => b.uniqueQuestions - a.uniqueQuestions)) {
    console.log(`  - ${c.name}: ${formatNum(c.uniqueQuestions)} unique | ${formatNum(c.totalMappings)} mappings | ${formatNum(c.liveMocks)} mocks`);
  }
  console.log(`\nWrote: ${path.basename(mdPath)} (${allRows.length} total subject rows in CSV)`);
  console.log(`Wrote: ${path.basename(csvPath)}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
