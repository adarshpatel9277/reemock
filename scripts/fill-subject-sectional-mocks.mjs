#!/usr/bin/env node
import { createCliSupabase, normalizeTextKey } from './supabase-cli.mjs';
import {
  pickBestSubjectForMock,
  questionMatchesExamSubject,
} from '../src/lib/subjectMatch.js';

const PAGE_SIZE = 1000;
const TARGET_MOCKS_PER_SUBJECT = 50;
const QUESTIONS_PER_MOCK = 25;
const MOCK_INSERT_BATCH = 50;
const LINK_INSERT_BATCH = 500;

function parseArgs(argv) {
  const args = new Set(argv.slice(2));
  const apply = args.has('--apply');
  const dryRun = args.has('--dry-run') || !apply;
  return { apply, dryRun };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parsePattern(patternJson) {
  if (!patternJson) return {};
  if (typeof patternJson === 'object') return patternJson;
  try {
    return JSON.parse(patternJson);
  } catch {
    return {};
  }
}

function getMarkingAndTimer(exam, subjectName) {
  const p = parsePattern(exam.pattern_json);
  const positive = Number.isFinite(Number(p.positive_marks)) && Number(p.positive_marks) > 0
    ? Number(p.positive_marks)
    : 1;
  const negative = Number.isFinite(Number(p.negative_marks)) && Number(p.negative_marks) >= 0
    ? Number(p.negative_marks)
    : 0;

  const subNorm = normalizeTextKey(subjectName);
  const isCalcHeavy =
    subNorm.includes('quant') ||
    subNorm.includes('math') ||
    subNorm.includes('numerical') ||
    subNorm.includes('arithmetic') ||
    subNorm.includes('physics') ||
    subNorm.includes('chemistry') ||
    subNorm.includes('reasoning') ||
    subNorm.includes('mental');
  const durationMinutes = isCalcHeavy ? 20 : 18;
  const totalMarks = Number((QUESTIONS_PER_MOCK * positive).toFixed(2));

  return { positive, negative, durationMinutes, totalMarks };
}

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

function pickNext25Questions({ pool, rng, unusedQueue, usedSet }) {
  const picked = [];
  const pickedInThisMock = new Set();
  let hadZeroOverlap = true;

  while (picked.length < QUESTIONS_PER_MOCK && unusedQueue.length > 0) {
    const qId = unusedQueue.shift();
    if (pickedInThisMock.has(qId)) continue;
    picked.push(qId);
    pickedInThisMock.add(qId);
    usedSet.add(qId);
  }

  // Only start a rotated pass after every unique question in the subject pool has been used once.
  if (picked.length < QUESTIONS_PER_MOCK) {
    hadZeroOverlap = false;
    let guard = 0;
    while (picked.length < QUESTIONS_PER_MOCK && guard < 4) {
      guard += 1;
      const rotated = seededShuffle(pool, rng);
      for (const qId of rotated) {
        if (picked.length >= QUESTIONS_PER_MOCK) break;
        if (pickedInThisMock.has(qId)) continue;
        picked.push(qId);
        pickedInThisMock.add(qId);
        unusedQueue.push(qId);
      }
    }
    // Remove the questions we just used immediately from the tail refill
    const tailSet = new Set(picked);
    for (let i = unusedQueue.length - 1; i >= 0; i -= 1) {
      if (tailSet.has(unusedQueue[i])) unusedQueue.splice(i, 1);
    }
  }

  return { questionIds: picked, isZeroOverlap: hadZeroOverlap };
}

async function main() {
  const { apply, dryRun } = parseArgs(process.argv);
  const db = createCliSupabase();

  console.log(`Mode: ${apply ? 'APPLY (inserting into Supabase)' : 'DRY RUN (read-only preview)'}`);
  console.log('Loading live tables (paginated by 1,000 rows)...');

  const [
    categories,
    exams,
    examSubjects,
    questions,
    examMappings,
    mockTests,
    mockTestQuestions,
  ] = await Promise.all([
    fetchAllRows(db, 'exam_categories', 'id, name, slug, display_order'),
    fetchAllRows(db, 'exams', 'id, category_id, name, slug, is_active, pattern_json'),
    fetchAllRows(db, 'exam_subjects', 'id, exam_id, name, slug, sort_order'),
    fetchAllRows(
      db,
      'questions',
      'id, test_id, section_name, subject, chapter_name, question_en, question_hi, status'
    ),
    fetchAllRows(db, 'question_exam_map', 'id, question_id, exam_id'),
    fetchAllRows(
      db,
      'mock_tests',
      'id, exam_id, exam_subject_id, university_subject_id, title, test_type, subject_name, is_published'
    ),
    fetchAllRows(db, 'mock_test_questions', 'id, test_id, question_id'),
  ]);

  const catById = new Map(categories.map((c) => [c.id, c]));
  const qById = new Map();
  for (const q of questions) {
    if (
      q.status === 'published' &&
      String(q.question_en || '').trim() &&
      String(q.question_hi || '').trim()
    ) {
      qById.set(q.id, q);
    }
  }

  // Track question counts per mock_test so empty mocks aren't counted as playable.
  const qIdsByTestId = new Map();
  const trackTestQ = (testId, qId) => {
    if (!testId || !qId) return;
    if (!qIdsByTestId.has(testId)) qIdsByTestId.set(testId, new Set());
    qIdsByTestId.get(testId).add(qId);
  };
  for (const link of mockTestQuestions) trackTestQ(link.test_id, link.question_id);
  for (const q of questions) {
    if (q.test_id) trackTestQ(q.test_id, q.id);
  }

  // Map published bilingual question IDs per exam
  const compPublishedMocks = mockTests.filter(
    (m) => m.is_published === true && !m.university_subject_id && m.exam_id
  );
  const qIdsByExam = new Map();
  const addExamQ = (examId, qId) => {
    if (!examId || !qById.has(qId)) return;
    if (!qIdsByExam.has(examId)) qIdsByExam.set(examId, new Set());
    qIdsByExam.get(examId).add(qId);
  };
  for (const m of examMappings) addExamQ(m.exam_id, m.question_id);
  for (const mock of compPublishedMocks) {
    const qSet = qIdsByTestId.get(mock.id);
    if (!qSet) continue;
    for (const qId of qSet) addExamQ(mock.exam_id, qId);
  }

  // Index existing titles and matched sectional/topic mocks per exam+subject
  const existingTitlesByExam = new Map();
  const existingMocksByExamSubj = new Map();
  const subjectsByExamId = new Map();
  for (const s of examSubjects) {
    if (!subjectsByExamId.has(s.exam_id)) subjectsByExamId.set(s.exam_id, []);
    subjectsByExamId.get(s.exam_id).push(s);
  }
  for (const m of mockTests) {
    if (!m.exam_id || m.university_subject_id) continue;
    if (!existingTitlesByExam.has(m.exam_id)) existingTitlesByExam.set(m.exam_id, new Set());
    existingTitlesByExam.get(m.exam_id).add(normalizeTextKey(m.title));

    if (!m.is_published) continue;
    if (m.test_type !== 'sectional' && m.test_type !== 'topic' && !m.exam_subject_id) continue;
    if ((qIdsByTestId.get(m.id)?.size || 0) === 0) continue;

    const es = subjectsByExamId.get(m.exam_id) || [];
    const matched = pickBestSubjectForMock(m, es);
    if (!matched) continue;
    const key = `${m.exam_id}::${matched.id}`;
    if (!existingMocksByExamSubj.has(key)) existingMocksByExamSubj.set(key, []);
    existingMocksByExamSubj.get(key).push(m);
  }

  const activeExams = exams
    .filter((e) => e.is_active)
    .sort((a, b) => {
      const ca = Number(catById.get(a.category_id)?.display_order || 99);
      const cb = Number(catById.get(b.category_id)?.display_order || 99);
      if (ca !== cb) return ca - cb;
      return String(a.name).localeCompare(String(b.name));
    });

  const plannedTests = []; // { payload, questionIds, isZeroOverlap, key }
  const summaryRows = [];

  for (const exam of activeExams) {
    const catName = catById.get(exam.category_id)?.name || 'Other';
    const subjs = (subjectsByExamId.get(exam.id) || []).sort(
      (a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)
    );
    const examPool = Array.from(qIdsByExam.get(exam.id) || []);
    const titleSet = existingTitlesByExam.get(exam.id) || new Set();
    existingTitlesByExam.set(exam.id, titleSet);

    for (const subj of subjs) {
      const key = `${exam.id}::${subj.id}`;
      const existing = existingMocksByExamSubj.get(key) || [];
      const existingSec = existing.filter((m) => m.test_type === 'sectional').length;
      const existingTopic = existing.filter((m) => m.test_type === 'topic').length;
      const existingTotal = existing.length;

      const matchedPoolSet = new Set();
      for (const qId of examPool) {
        const q = qById.get(qId);
        if (q && questionMatchesExamSubject(q, subj.name)) {
          matchedPoolSet.add(qId);
        }
      }
      // Also include any questions already linked inside existing matched mocks for this subject
      for (const m of existing) {
        const qSet = qIdsByTestId.get(m.id);
        if (!qSet) continue;
        for (const qId of qSet) {
          if (qById.has(qId)) matchedPoolSet.add(qId);
        }
      }

      const pool = Array.from(matchedPoolSet).sort();
      const needed = Math.max(0, TARGET_MOCKS_PER_SUBJECT - existingTotal);

      if (pool.length < QUESTIONS_PER_MOCK || needed === 0) {
        summaryRows.push({
          catName,
          exam: exam.name,
          subject: subj.name,
          poolSize: pool.length,
          existingSec,
          existingTopic,
          toCreate: 0,
          zeroOverlap: 0,
          rotated: 0,
          note: pool.length < QUESTIONS_PER_MOCK ? 'SKIP (<25 Qs)' : 'FULL (>=50)',
        });
        continue;
      }

      const rng = createSeededRng(hashSeed(`${exam.slug}::${subj.slug || subj.name}`));
      const unusedQueue = seededShuffle(pool, rng);
      const usedSet = new Set();
      const { positive, negative, durationMinutes, totalMarks } = getMarkingAndTimer(exam, subj.name);

      let zeroOverlapCount = 0;
      let rotatedCount = 0;
      let createdForSubj = 0;
      let seqNum = existingSec + 1;

      while (createdForSubj < needed) {
        let title = `${exam.name} — ${subj.name} Sectional Mock #${String(seqNum).padStart(2, '0')}`;
        // Guarantee idempotency: skip numbers whose title already exists in this exam
        while (titleSet.has(normalizeTextKey(title))) {
          seqNum += 1;
          title = `${exam.name} — ${subj.name} Sectional Mock #${String(seqNum).padStart(2, '0')}`;
        }
        titleSet.add(normalizeTextKey(title));

        const { questionIds, isZeroOverlap } = pickNext25Questions({
          pool,
          rng,
          unusedQueue,
          usedSet,
        });
        if (questionIds.length < QUESTIONS_PER_MOCK) break;

        if (isZeroOverlap) zeroOverlapCount += 1;
        else rotatedCount += 1;

        plannedTests.push({
          payload: {
            exam_id: exam.id,
            exam_subject_id: subj.id,
            university_subject_id: null,
            slot_number: null,
            title,
            test_type: 'sectional',
            subject_name: subj.name,
            duration_minutes: durationMinutes,
            positive_marks: positive,
            negative_marks: negative,
            total_marks: totalMarks,
            is_free: true,
            is_published: true,
            status: 'published',
          },
          questionIds,
          key,
        });

        createdForSubj += 1;
        seqNum += 1;
      }

      summaryRows.push({
        catName,
        exam: exam.name,
        subject: subj.name,
        poolSize: pool.length,
        existingSec,
        existingTopic,
        toCreate: createdForSubj,
        zeroOverlap: zeroOverlapCount,
        rotated: rotatedCount,
        note: 'OK',
      });
    }
  }

  // Print concise table
  let totalZero = 0;
  let totalRotated = 0;
  console.log('\nCategory | Exam | Subject | Pool Qs | Exist (S+T) | New | Zero-Overlap | Rotated | Status');
  console.log('-'.repeat(110));
  for (const r of summaryRows) {
    totalZero += r.zeroOverlap;
    totalRotated += r.rotated;
    console.log(
      `${r.catName} | ${r.exam} | ${r.subject} | ${r.poolSize} | ${r.existingSec + r.existingTopic} (${r.existingSec}+${r.existingTopic}) | ${r.toCreate} | ${r.zeroOverlap} | ${r.rotated} | ${r.note}`
    );
  }
  console.log('-'.repeat(110));
  console.log(
    `TOTAL PLANNED: ${plannedTests.length} new 25-Q sectional mocks (${totalZero} zero-overlap, ${totalRotated} rotated) => ${plannedTests.length * QUESTIONS_PER_MOCK} mock_test_questions rows.`
  );

  if (dryRun) {
    console.log('\nDry run complete. No database rows were inserted. Re-run with --apply to insert.');
    return;
  }

  if (plannedTests.length === 0) {
    console.log('\nNothing to insert — all qualifying subjects already have 50+ mocks.');
    return;
  }

  console.log(`\nInserting ${plannedTests.length} mock_tests in batches of ${MOCK_INSERT_BATCH}...`);
  const linkRows = [];
  let insertedMocks = 0;

  for (let i = 0; i < plannedTests.length; i += MOCK_INSERT_BATCH) {
    const chunk = plannedTests.slice(i, i + MOCK_INSERT_BATCH);
    const { data, error } = await db
      .from('mock_tests')
      .insert(chunk.map((item) => item.payload))
      .select('id, title');

    if (error) {
      throw new Error(`Failed inserting mock_tests batch at ${i}: ${error.message}`);
    }

    const idByTitle = new Map((data || []).map((row) => [normalizeTextKey(row.title), row.id]));
    for (const item of chunk) {
      const testId = idByTitle.get(normalizeTextKey(item.payload.title));
      if (!testId) {
        throw new Error(`Inserted mock missing returned ID for title: ${item.payload.title}`);
      }
      insertedMocks += 1;
      item.questionIds.forEach((qId, idx) => {
        linkRows.push({
          test_id: testId,
          question_id: qId,
          question_order: idx + 1,
        });
      });
    }
    if ((i + MOCK_INSERT_BATCH) % 500 === 0 || i + MOCK_INSERT_BATCH >= plannedTests.length) {
      console.log(`  Inserted mocks: ${insertedMocks} / ${plannedTests.length}`);
    }
  }

  console.log(`\nInserting ${linkRows.length} mock_test_questions in batches of ${LINK_INSERT_BATCH}...`);
  let insertedLinks = 0;
  for (let i = 0; i < linkRows.length; i += LINK_INSERT_BATCH) {
    const chunk = linkRows.slice(i, i + LINK_INSERT_BATCH);
    const { error } = await db.from('mock_test_questions').insert(chunk);
    if (error) {
      throw new Error(`Failed inserting mock_test_questions batch at ${i}: ${error.message}`);
    }
    insertedLinks += chunk.length;
    if (insertedLinks % 5000 === 0 || insertedLinks === linkRows.length) {
      console.log(`  Inserted links: ${insertedLinks} / ${linkRows.length}`);
    }
  }

  console.log(`\nDONE: Inserted ${insertedMocks} mocks and ${insertedLinks} mock_test_questions rows.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
