#!/usr/bin/env node
import {
  createCliSupabase,
  ensureTargetExams,
  fetchExamsLookup,
  insertSingleWithColumnFallback,
  normalizeTextKey,
} from './supabase-cli.mjs';

const SUBJECT_ALIASES = new Map([
  ['reasoning ability', ['reasoning ability', 'general intelligence & reasoning', 'reasoning']],
  ['general knowledge', ['general knowledge', 'general awareness', 'gk', 'up special']],
  ['english language', ['english language', 'english comprehension', 'english']],
  ['computer awareness', ['computer awareness', 'computer knowledge', 'computer']],
  ['quantitative aptitude', ['quantitative aptitude', 'maths', 'mathematics', 'numerical ability']],
  ['general science', ['general science', 'science']],
  ['general hindi', ['general hindi', 'hindi']],
]);

function subjectMatches(qSubject, targetSubject) {
  const qNorm = normalizeTextKey(qSubject);
  const tNorm = normalizeTextKey(targetSubject);
  if (qNorm === tNorm) return true;
  const aliases = SUBJECT_ALIASES.get(tNorm);
  if (aliases && aliases.includes(qNorm)) return true;
  return qNorm.includes(tNorm) || tNorm.includes(qNorm);
}

function topicMatches(qChapter, qSubject, targetTokens) {
  const cNorm = normalizeTextKey(qChapter);
  const sNorm = normalizeTextKey(qSubject);
  return targetTokens.some((tok) => {
    const t = normalizeTextKey(tok);
    return cNorm.includes(t) || sNorm === t;
  });
}

function printUsage() {
  console.log(`
Usage:
  node scripts/build-tests-from-bank.mjs --exam <slug> --type <full_mock|sectional|topic> [options]

Options:
  --exam <slug>             Required exam slug (e.g. ssc-cgl)
  --type <type>             Test type: full_mock | sectional | topic (default: full_mock)
  --title <text>            Custom test title (auto-generated if omitted)
  --subject <name>          Subject / section name (required for single sectional test)
  --chapter <name>          Chapter / topic name (required for single topic test)
  --count <n>               Number of questions per test (defaults: full_mock=100, sectional=25, topic=15)
  --min-questions <n>       Minimum questions required to assemble a test (defaults: full_mock=10, sectional=10, topic=5)
  --sections <spec>         Section quotas for full_mock, e.g. "Quantitative Aptitude:25,Reasoning:25"
  --difficulty <val>        Filter single difficulty (easy|moderate|hard)
  --duration <mins>         Duration in minutes (defaults: full_mock=60, sectional=20, topic=15)
  --pos <marks>             Marks per correct answer (default: 2)
  --neg <marks>             Negative marks per wrong answer (default: 0.5)
  --cutoff <marks>          Optional expected cutoff marks
  --batch-slug <slug>       Optional paid batch slug (marks test as paid if provided)
  --paid                    Mark created test as is_free=false
  --draft                   Create test as is_published=false
  --include-approved        Include status="approved" alongside status="published"
  --avoid-reuse             Prefer questions not yet linked in mock_test_questions for this exam
  --auto-all                For sectional/topic: build tests for all qualifying subjects/chapters
  --dry-run                 Preview assembled test plans without inserting DB rows
  --help, -h                Show help
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = {
    examSlug: '',
    type: 'full_mock',
    title: '',
    subject: '',
    chapter: '',
    count: null,
    minQuestions: null,
    sectionsSpec: '',
    difficulty: 'all',
    duration: null,
    pos: 2,
    neg: 0.5,
    cutoff: null,
    batchSlug: '',
    paid: false,
    draft: false,
    includeApproved: false,
    avoidReuse: false,
    autoAll: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const nextVal = () => {
      if (i + 1 >= args.length) {
        throw new Error(`Missing value after ${arg}`);
      }
      i += 1;
      return args[i];
    };

    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--exam') opts.examSlug = nextVal().trim().toLowerCase();
    else if (arg === '--type') opts.type = nextVal().trim().toLowerCase();
    else if (arg === '--title') opts.title = nextVal().trim();
    else if (arg === '--subject') opts.subject = nextVal().trim();
    else if (arg === '--chapter') opts.chapter = nextVal().trim();
    else if (arg === '--count') opts.count = Number(nextVal());
    else if (arg === '--min-questions') opts.minQuestions = Number(nextVal());
    else if (arg === '--sections') opts.sectionsSpec = nextVal().trim();
    else if (arg === '--difficulty')
      opts.difficulty = nextVal().trim().toLowerCase();
    else if (arg === '--duration') opts.duration = Number(nextVal());
    else if (arg === '--pos') opts.pos = Number(nextVal());
    else if (arg === '--neg') opts.neg = Number(nextVal());
    else if (arg === '--cutoff') opts.cutoff = Number(nextVal());
    else if (arg === '--batch-slug') opts.batchSlug = nextVal().trim().toLowerCase();
    else if (arg === '--paid') opts.paid = true;
    else if (arg === '--draft') opts.draft = true;
    else if (arg === '--include-approved') opts.includeApproved = true;
    else if (arg === '--avoid-reuse') opts.avoidReuse = true;
    else if (arg === '--auto-all') opts.autoAll = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return opts;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function parseSectionsSpec(spec) {
  if (!spec) return [];
  return spec
    .split(',')
    .map((part) => {
      const [nameRaw, countRaw] = part.split(':').map((s) => s.trim());
      const count = Number(countRaw);
      if (!nameRaw || !Number.isFinite(count) || count <= 0) return null;
      return { subject: nameRaw, count: Math.round(count) };
    })
    .filter(Boolean);
}

async function fetchMappedQuestionPool(db, examId, includeApproved) {
  const idSet = new Set();

  // Primary source: #17 question_exam_map
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from('question_exam_map')
      .select('question_id')
      .eq('exam_id', examId)
      .range(from, from + 999);

    if (error) break;
    const rows = data ?? [];
    for (const r of rows) {
      if (r?.question_id) idSet.add(r.question_id);
    }
    if (rows.length < 1000) break;
  }

  // Legacy compatibility: existing mock_tests for exam
  const { data: examTests } = await db
    .from('mock_tests')
    .select('id, title')
    .eq('exam_id', examId);

  const examTestIds = (examTests ?? []).map((t) => t.id);
  if (examTestIds.length > 0) {
    for (let i = 0; i < examTestIds.length; i += 50) {
      const chunk = examTestIds.slice(i, i + 50);
      const { data: legacyQs } = await db
        .from('questions')
        .select('id')
        .in('test_id', chunk)
        .limit(5000);
      for (const q of legacyQs ?? []) {
        if (q?.id) idSet.add(q.id);
      }
    }
  }

  const allIds = Array.from(idSet);
  if (allIds.length === 0) {
    return { questions: [], existingTests: examTests ?? [], usedQuestionIds: new Set() };
  }

  const allowedStatuses = includeApproved
    ? new Set(['published', 'approved'])
    : new Set(['published']);

  const loaded = [];
  for (let i = 0; i < allIds.length; i += 200) {
    const idChunk = allIds.slice(i, i + 200);
    let res = await db
      .from('questions')
      .select('id, section_name, subject, chapter_name, topic, difficulty, status')
      .in('id', idChunk);

    if (res.error) {
      res = await db
        .from('questions')
        .select('id, section_name, chapter_name')
        .in('id', idChunk);
    }
    if (res.error) {
      throw new Error(`Failed loading questions: ${res.error.message}`);
    }

    for (const row of res.data ?? []) {
      const st = row.status ? String(row.status).toLowerCase() : 'published';
      if (!allowedStatuses.has(st)) continue;
      loaded.push({
        id: row.id,
        subject: row.subject || row.section_name || 'General',
        chapter: row.chapter_name || row.topic || 'General',
        subtopic: row.topic || '',
        difficulty: row.difficulty || 'moderate',
        status: st,
      });
    }
  }

  const usedQuestionIds = new Set();
  if (examTestIds.length > 0) {
    for (let i = 0; i < examTestIds.length; i += 50) {
      const chunk = examTestIds.slice(i, i + 50);
      const { data: links, error } = await db
        .from('mock_test_questions')
        .select('question_id')
        .in('test_id', chunk);
      if (error) break;
      for (const l of links ?? []) {
        if (l?.question_id) usedQuestionIds.add(l.question_id);
      }
    }
  }

  return { questions: loaded, existingTests: examTests ?? [], usedQuestionIds };
}

function selectBalancedFullMock(pool, targetCount, sectionSpecs) {
  if (sectionSpecs.length > 0) {
    const selected = [];
    const selectedIds = new Set();
    for (const spec of sectionSpecs) {
      const matching = shuffle(
        pool.filter(
          (q) => !selectedIds.has(q.id) && subjectMatches(q.subject, spec.subject)
        )
      ).slice(0, spec.count);

      for (const q of matching) {
        selected.push(q);
        selectedIds.add(q.id);
      }
    }
    return selected;
  }

  const bySubject = new Map();
  for (const q of shuffle(pool)) {
    const s = q.subject || 'General';
    if (!bySubject.has(s)) bySubject.set(s, []);
    bySubject.get(s).push(q);
  }

  const subjects = Array.from(bySubject.keys());
  const selected = [];
  const cursors = Object.fromEntries(subjects.map((s) => [s, 0]));

  while (selected.length < targetCount) {
    let addedInRound = false;
    for (const s of subjects) {
      if (selected.length >= targetCount) break;
      const list = bySubject.get(s);
      const idx = cursors[s];
      if (idx < list.length) {
        selected.push(list[idx]);
        cursors[s] = idx + 1;
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
  }

  // Group nicely by subject order so CBT section tabs stay tidy
  const subjectOrder = new Map(subjects.map((s, idx) => [s, idx]));
  return selected.sort(
    (a, b) =>
      (subjectOrder.get(a.subject) ?? 0) - (subjectOrder.get(b.subject) ?? 0)
  );
}

async function createAndLinkTest(db, exam, batchId, plan, opts) {
  // Strictly idempotent check by normalized title & exam_id
  const { data: existingList } = await db
    .from('mock_tests')
    .select('id, title, test_type, is_published')
    .eq('exam_id', exam.id);

  const wantedKey = normalizeTextKey(plan.title);
  const existingMatch = (existingList ?? []).find(
    (t) => normalizeTextKey(t.title) === wantedKey
  );

  if (existingMatch) {
    const { count: existingLinks } = await db
      .from('mock_test_questions')
      .select('question_id', { count: 'exact', head: true })
      .eq('test_id', existingMatch.id);

    if ((existingLinks ?? 0) > 0) {
      return { ...existingMatch, skippedDuplicate: true };
    }

    const backfillRows = plan.questions.map((q, idx) => ({
      test_id: existingMatch.id,
      question_id: q.id,
      question_order: idx + 1,
    }));
    for (let i = 0; i < backfillRows.length; i += 100) {
      await db.from('mock_test_questions').insert(backfillRows.slice(i, i + 100));
    }
    return { ...existingMatch, skippedDuplicate: true };
  }

  const testPayload = {
    exam_id: exam.id,
    batch_id: batchId || null,
    title: plan.title,
    test_type: plan.testType,
    subject_name: plan.subjectName || null,
    topic_name: plan.topicName || null,
    duration_minutes: plan.durationMinutes,
    total_marks: Number((plan.questions.length * opts.pos).toFixed(2)),
    positive_marks: opts.pos,
    negative_marks: opts.neg,
    cutoff_marks:
      opts.cutoff !== null && Number.isFinite(opts.cutoff) ? opts.cutoff : null,
    is_free: !opts.paid && !batchId,
    is_published: !opts.draft,
  };

  const { data: created, error: createErr } = await insertSingleWithColumnFallback(
    db,
    'mock_tests',
    testPayload,
    '*'
  );

  if (createErr || !created) {
    throw new Error(
      `Failed inserting mock_tests ("${plan.title}"): ${createErr?.message || 'Unknown error'}`
    );
  }

  // Link without duplicating questions (#17)
  const linkRows = plan.questions.map((q, idx) => ({
    test_id: created.id,
    question_id: q.id,
    question_order: idx + 1,
  }));

  for (let i = 0; i < linkRows.length; i += 100) {
    const chunk = linkRows.slice(i, i + 100);
    const { error: linkErr } = await db
      .from('mock_test_questions')
      .insert(chunk);

    if (linkErr) {
      throw new Error(
        `Created mock_test (${created.id}) but failed linking mock_test_questions: ${linkErr.message}`
      );
    }
  }

  return created;
}

async function runRollout48(db, dryRun) {
  const { bySlug } = await fetchExamsLookup(db);
  const poolCache = new Map();
  const getPool = async (slug) => {
    if (!poolCache.has(slug)) {
      const exam = bySlug.get(slug);
      if (!exam) throw new Error(`Missing required exam slug: ${slug}`);
      const res = await fetchMappedQuestionPool(db, exam.id, false);
      poolCache.set(slug, { exam, ...res });
    }
    return poolCache.get(slug);
  };

  const fullMockSpecs = [
    {
      examSlug: 'ssc-cgl',
      title: 'SSC CGL Tier-1 Full Mock #1',
      durationMinutes: 60,
      pos: 2,
      neg: 0.5,
      cutoff: 135,
      sections: [
        { subject: 'Quantitative Aptitude', count: 25 },
        { subject: 'Reasoning Ability', count: 25 },
        { subject: 'General Knowledge', count: 25 },
        { subject: 'English Language', count: 25 },
      ],
    },
    {
      examSlug: 'rrb-ntpc',
      title: 'RRB NTPC CBT-1 Full Mock #1',
      durationMinutes: 90,
      pos: 1,
      neg: 0.33,
      cutoff: 68,
      sections: [
        { subject: 'Quantitative Aptitude', count: 30 },
        { subject: 'Reasoning Ability', count: 30 },
        { subject: 'General Knowledge', count: 20 },
        { subject: 'General Science', count: 12 },
        { subject: 'Computer Awareness', count: 8 },
      ],
    },
    {
      examSlug: 'up-police',
      title: 'UP Police Constable Full Mock #1',
      durationMinutes: 120,
      pos: 2,
      neg: 0.5,
      cutoff: 140,
      sections: [
        { subject: 'General Knowledge', count: 25 },
        { subject: 'General Hindi', count: 25 },
        { subject: 'Quantitative Aptitude', count: 25 },
        { subject: 'Reasoning Ability', count: 25 },
      ],
    },
  ];

  const sectionalSpecs = [
    // 3 Quantitative Aptitude
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Quantitative Aptitude Sectional Test', subject: 'Quantitative Aptitude', count: 25, durationMinutes: 25, pos: 2, neg: 0.5, cutoff: 35 },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Quantitative Aptitude Sectional Test', subject: 'Quantitative Aptitude', count: 25, durationMinutes: 25, pos: 2, neg: 0.5, cutoff: 34 },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Quantitative Aptitude Sectional Test', subject: 'Quantitative Aptitude', count: 25, durationMinutes: 25, pos: 1, neg: 0.33, cutoff: 17 },
    // 3 Reasoning Ability
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Reasoning Ability Sectional Test', subject: 'Reasoning Ability', count: 25, durationMinutes: 20, pos: 2, neg: 0.5, cutoff: 38 },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Reasoning Ability Sectional Test', subject: 'Reasoning Ability', count: 25, durationMinutes: 22, pos: 1, neg: 0.33, cutoff: 18 },
    { examSlug: 'up-police', title: 'UP Police Constable — Reasoning Ability Sectional Test', subject: 'Reasoning Ability', count: 25, durationMinutes: 25, pos: 2, neg: 0.5, cutoff: 36 },
    // 3 General Knowledge
    { examSlug: 'ssc-cgl', title: 'SSC CGL — General Knowledge Sectional Test', subject: 'General Knowledge', count: 25, durationMinutes: 15, pos: 2, neg: 0.5, cutoff: 30 },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — General Knowledge Sectional Test', subject: 'General Knowledge', count: 25, durationMinutes: 15, pos: 1, neg: 0.33, cutoff: 16 },
    { examSlug: 'up-police', title: 'UP Police Constable — General Knowledge & UP GK Sectional Test', subject: 'General Knowledge', count: 25, durationMinutes: 18, pos: 2, neg: 0.5, cutoff: 30 },
    // 2 General Science
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — General Science Sectional Test', subject: 'General Science', count: 25, durationMinutes: 18, pos: 1, neg: 0.33, cutoff: 17 },
    { examSlug: 'upsssc-pet', title: 'UPSSSC PET — General Science Sectional Test', subject: 'General Science', count: 25, durationMinutes: 18, pos: 1, neg: 0.25, cutoff: 16 },
    // 2 English Language
    { examSlug: 'ssc-cgl', title: 'SSC CGL — English Language Sectional Test', subject: 'English Language', count: 25, durationMinutes: 18, pos: 2, neg: 0.5, cutoff: 36 },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — English Language Sectional Test', subject: 'English Language', count: 25, durationMinutes: 18, pos: 2, neg: 0.5, cutoff: 35 },
    // 1 General Hindi
    { examSlug: 'up-police', title: 'UP Police Constable — General Hindi Sectional Test', subject: 'General Hindi', count: 25, durationMinutes: 18, pos: 2, neg: 0.5, cutoff: 34 },
    // 1 Computer Awareness
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Computer Awareness Sectional Test', subject: 'Computer Awareness', count: 25, durationMinutes: 15, pos: 2, neg: 0.5, cutoff: 32 },
  ];

  const topicSpecs = [
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Percentage Topic Test', subject: 'Quantitative Aptitude', chapter: 'Percentage', tokens: ['percentage'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Profit & Loss Topic Test', subject: 'Quantitative Aptitude', chapter: 'Profit & Loss', tokens: ['profit & loss', 'profit and loss'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Ratio & Proportion Topic Test', subject: 'Quantitative Aptitude', chapter: 'Ratio & Proportion', tokens: ['ratio & proportion', 'ratio'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Time & Work Topic Test', subject: 'Quantitative Aptitude', chapter: 'Time & Work', tokens: ['time & work'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — SI & CI Topic Test', subject: 'Quantitative Aptitude', chapter: 'Simple & Compound Interest', tokens: ['simple & compound interest'] },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Number System & HCF-LCM Topic Test', subject: 'Quantitative Aptitude', chapter: 'Number System & HCF-LCM', tokens: ['number system', 'hcf-lcm'] },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Average & Partnership Topic Test', subject: 'Quantitative Aptitude', chapter: 'Average & Partnership', tokens: ['average', 'partnership'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Speed, Time, Distance & Trains Topic Test', subject: 'Quantitative Aptitude', chapter: 'Speed, Time, Distance & Trains', tokens: ['speed', 'distance', 'trains'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Algebra & Simplification Topic Test', subject: 'Quantitative Aptitude', chapter: 'Algebra & Simplification', tokens: ['algebra', 'simplification'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Geometry & Mensuration Topic Test', subject: 'Quantitative Aptitude', chapter: 'Geometry & Mensuration', tokens: ['geometry', 'mensuration'] },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Number & Alphabet Series Topic Test', subject: 'Reasoning Ability', chapter: 'Number & Alphabet Series', tokens: ['series'] },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Coding-Decoding Topic Test', subject: 'Reasoning Ability', chapter: 'Coding-Decoding', tokens: ['coding'] },
    { examSlug: 'ssc-chsl', title: 'SSC CHSL — Analogy Topic Test', subject: 'Reasoning Ability', chapter: 'Analogy', tokens: ['analogy'] },
    { examSlug: 'up-police', title: 'UP Police — Blood Relations Topic Test', subject: 'Reasoning Ability', chapter: 'Blood Relations', tokens: ['blood relations'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Direction Sense Topic Test', subject: 'Reasoning Ability', chapter: 'Direction Sense', tokens: ['direction sense'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Ranking & Order Topic Test', subject: 'Reasoning Ability', chapter: 'Ranking & Order', tokens: ['ranking'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Syllogism Topic Test', subject: 'Reasoning Ability', chapter: 'Syllogism', tokens: ['syllogism'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Seating Arrangement & Puzzles Topic Test', subject: 'Reasoning Ability', chapter: 'Seating Arrangement & Puzzles', tokens: ['seating', 'puzzles'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Calendar & Clock Topic Test', subject: 'Reasoning Ability', chapter: 'Calendar & Clock', tokens: ['clock', 'calendar'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Indian History Topic Test', subject: 'General Knowledge', chapter: 'Indian History', tokens: ['indian history', 'history'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Indian Polity & Constitution Topic Test', subject: 'General Knowledge', chapter: 'Indian Polity & Constitution', tokens: ['polity', 'constitution'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Indian Economy & Banking Topic Test', subject: 'General Knowledge', chapter: 'Indian Economy & Banking', tokens: ['economy', 'banking'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Indian Geography & Rivers Topic Test', subject: 'General Knowledge', chapter: 'Indian Geography & Rivers', tokens: ['geography', 'rivers'] },
    { examSlug: 'upsssc-pet', title: 'UPSSSC PET — UP Special GK Topic Test', subject: 'General Knowledge', chapter: 'Uttar Pradesh Special GK', tokens: ['uttar pradesh', 'up governance', 'up special'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Physics Topic Test', subject: 'General Science', chapter: 'Physics', tokens: ['physics', 'mechanics', 'optics', 'units, heat'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Chemistry Topic Test', subject: 'General Science', chapter: 'Chemistry', tokens: ['chemistry', 'atomic structure', 'acids'] },
    { examSlug: 'rrb-ntpc', title: 'RRB NTPC — Biology Topic Test', subject: 'General Science', chapter: 'Biology', tokens: ['biology', 'human anatomy', 'cell biology'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — English Grammar & Vocabulary Topic Test', subject: 'English Language', chapter: 'Grammar, SVA & Vocabulary', tokens: ['grammar', 'error', 'synonyms', 'idioms', 'substitution'] },
    { examSlug: 'upsssc-pet', title: 'UPSSSC PET — General Hindi Topic Test', subject: 'General Hindi', chapter: 'संधि, समास, पर्यायवाची व मुहावरे', tokens: ['general hindi', 'संधि', 'पर्यायवाची', 'मुहावरे', 'उपसर्ग', 'वाक्य'] },
    { examSlug: 'ssc-cgl', title: 'SSC CGL — Computer Fundamentals Topic Test', subject: 'Computer Awareness', chapter: 'Computer Fundamentals & Memory', tokens: ['computer fundamentals', 'operating systems', 'internet'] },
  ];

  let createdCount = 0;
  let skippedCount = 0;

  for (const spec of fullMockSpecs) {
    const { exam, questions: pool } = await getPool(spec.examSlug);
    const chosen = selectBalancedFullMock(pool, 100, spec.sections);
    if (dryRun) {
      console.log(`[PLAN full_mock] ${spec.title} -> ${chosen.length} Qs`);
      continue;
    }
    const res = await createAndLinkTest(
      db,
      exam,
      null,
      {
        testType: 'full_mock',
        title: spec.title,
        subjectName: null,
        topicName: null,
        durationMinutes: spec.durationMinutes,
        questions: chosen,
      },
      { pos: spec.pos, neg: spec.neg, cutoff: spec.cutoff, paid: false, draft: false }
    );
    if (res.skippedDuplicate) skippedCount += 1;
    else createdCount += 1;
    console.log(`[${res.skippedDuplicate ? 'EXISTS' : 'CREATED'}] full_mock: "${spec.title}" (${chosen.length} Qs)`);
  }

  for (const spec of sectionalSpecs) {
    const { exam, questions: pool } = await getPool(spec.examSlug);
    const chosen = shuffle(pool.filter((q) => subjectMatches(q.subject, spec.subject))).slice(0, spec.count);
    if (chosen.length < 10) {
      throw new Error(`Insufficient pool (${chosen.length}) for sectional "${spec.title}"`);
    }
    if (dryRun) {
      console.log(`[PLAN sectional] ${spec.title} -> ${chosen.length} Qs`);
      continue;
    }
    const res = await createAndLinkTest(
      db,
      exam,
      null,
      {
        testType: 'sectional',
        title: spec.title,
        subjectName: spec.subject,
        topicName: null,
        durationMinutes: spec.durationMinutes,
        questions: chosen,
      },
      { pos: spec.pos, neg: spec.neg, cutoff: spec.cutoff, paid: false, draft: false }
    );
    if (res.skippedDuplicate) skippedCount += 1;
    else createdCount += 1;
    console.log(`[${res.skippedDuplicate ? 'EXISTS' : 'CREATED'}] sectional: "${spec.title}" (${chosen.length} Qs)`);
  }

  for (const spec of topicSpecs) {
    const { exam, questions: pool } = await getPool(spec.examSlug);
    const chosen = shuffle(
      pool.filter((q) => topicMatches(q.chapter, q.subject, spec.tokens))
    ).slice(0, 15);
    if (chosen.length < 10) {
      throw new Error(`Insufficient pool (${chosen.length}) for topic "${spec.title}"`);
    }
    if (dryRun) {
      console.log(`[PLAN topic] ${spec.title} -> ${chosen.length} Qs`);
      continue;
    }
    const res = await createAndLinkTest(
      db,
      exam,
      null,
      {
        testType: 'topic',
        title: spec.title,
        subjectName: spec.subject,
        topicName: spec.chapter,
        durationMinutes: 15,
        questions: chosen,
      },
      { pos: 2, neg: 0.5, cutoff: 18, paid: false, draft: false }
    );
    if (res.skippedDuplicate) skippedCount += 1;
    else createdCount += 1;
    console.log(`[${res.skippedDuplicate ? 'EXISTS' : 'CREATED'}] topic: "${spec.title}" (${chosen.length} Qs)`);
  }

  console.log(`\n=== 48-Test Rollout Summary: Created=${createdCount}, Already Existed=${skippedCount} ===`);
}

async function main() {
  const opts = parseArgs(process.argv);
  if (opts.help) {
    printUsage();
    process.exit(0);
  }

  const projectRoot = process.cwd();
  const db = createCliSupabase(projectRoot);
  await ensureTargetExams(db);

  if (!opts.examSlug) {
    await runRollout48(db, opts.dryRun);
    return;
  }

  const normalizedType =
    opts.type === 'topic_wise' || opts.type === 'topic-wise'
      ? 'topic'
      : opts.type;

  if (!['full_mock', 'sectional', 'topic'].includes(normalizedType)) {
    throw new Error('--type must be one of full_mock, sectional, topic.');
  }

  if (
    opts.difficulty !== 'all' &&
    !['easy', 'moderate', 'hard'].includes(opts.difficulty)
  ) {
    throw new Error('--difficulty must be easy, moderate, or hard.');
  }

  const defaultCounts = { full_mock: 100, sectional: 25, topic: 15 };
  const defaultMins = { full_mock: 10, sectional: 10, topic: 5 };
  const defaultDurations = { full_mock: 60, sectional: 20, topic: 15 };

  const targetCount = Math.max(
    1,
    Number(opts.count || defaultCounts[normalizedType])
  );
  const minQuestions = Math.max(
    1,
    Number(opts.minQuestions || defaultMins[normalizedType])
  );
  const durationMinutes = Math.max(
    1,
    Number(opts.duration || defaultDurations[normalizedType])
  );

  const { bySlug } = await fetchExamsLookup(db);

  const exam = bySlug.get(opts.examSlug);
  if (!exam) {
    const known = Array.from(bySlug.keys()).join(', ');
    throw new Error(
      `Exam slug "${opts.examSlug}" not found. Available slugs: ${known || 'none'}`
    );
  }

  let batchId = null;
  if (opts.batchSlug) {
    const { data: batchRow, error: bErr } = await db
      .from('batches')
      .select('id, title')
      .eq('slug', opts.batchSlug)
      .maybeSingle();
    if (bErr || !batchRow) {
      throw new Error(`Batch slug "${opts.batchSlug}" not found.`);
    }
    batchId = batchRow.id;
  }

  const { questions, existingTests, usedQuestionIds } =
    await fetchMappedQuestionPool(db, exam.id, opts.includeApproved);

  let pool = questions;
  if (opts.difficulty !== 'all') {
    pool = pool.filter(
      (q) => normalizeTextKey(q.difficulty) === opts.difficulty
    );
  }
  if (opts.avoidReuse && usedQuestionIds.size > 0) {
    const unused = pool.filter((q) => !usedQuestionIds.has(q.id));
    if (unused.length > 0) pool = unused;
  }

  if (pool.length === 0) {
    throw new Error(
      `No eligible ${opts.includeApproved ? 'published/approved' : 'published'} questions found for exam "${exam.name}".`
    );
  }

  const plans = [];

  if (normalizedType === 'full_mock') {
    const specs = parseSectionsSpec(opts.sectionsSpec);
    const chosen = selectBalancedFullMock(pool, targetCount, specs);
    if (chosen.length < minQuestions) {
      throw new Error(
        `Only ${chosen.length} eligible questions found for "${exam.name}" (min-questions=${minQuestions}).`
      );
    }
    const existingNum =
      existingTests.filter((t) => /full mock/i.test(t.title)).length + 1;
    plans.push({
      testType: 'full_mock',
      title: opts.title || `${exam.name} Full Mock #${existingNum}`,
      subjectName: null,
      topicName: null,
      durationMinutes,
      questions: chosen,
    });
  } else if (normalizedType === 'sectional') {
    if (opts.autoAll) {
      const bySubj = new Map();
      for (const q of pool) {
        if (!bySubj.has(q.subject)) bySubj.set(q.subject, []);
        bySubj.get(q.subject).push(q);
      }
      for (const [subj, list] of bySubj.entries()) {
        const chosen = shuffle(list).slice(0, targetCount);
        if (chosen.length < minQuestions) continue;
        plans.push({
          testType: 'sectional',
          title: `${exam.name} — ${subj} Sectional Test`,
          subjectName: subj,
          topicName: null,
          durationMinutes,
          questions: chosen,
        });
      }
      if (plans.length === 0) {
        throw new Error(
          `No subjects met min-questions=${minQuestions} for "${exam.name}".`
        );
      }
    } else {
      if (!opts.subject) {
        throw new Error(
          'For --type sectional, specify --subject "<Subject Name>" or --auto-all.'
        );
      }
      const subjKey = normalizeTextKey(opts.subject);
      const chosen = shuffle(
        pool.filter((q) => normalizeTextKey(q.subject) === subjKey)
      ).slice(0, targetCount);

      if (chosen.length < minQuestions) {
        throw new Error(
          `Only ${chosen.length} eligible questions found in subject "${opts.subject}" (min-questions=${minQuestions}).`
        );
      }
      const displaySubj = chosen[0].subject;
      plans.push({
        testType: 'sectional',
        title: opts.title || `${exam.name} — ${displaySubj} Sectional Test`,
        subjectName: displaySubj,
        topicName: null,
        durationMinutes,
        questions: chosen,
      });
    }
  } else if (normalizedType === 'topic') {
    if (opts.autoAll) {
      const byTopic = new Map();
      for (const q of pool) {
        if (
          opts.subject &&
          normalizeTextKey(q.subject) !== normalizeTextKey(opts.subject)
        ) {
          continue;
        }
        const key = `${q.subject}::${q.chapter}`;
        if (!byTopic.has(key)) byTopic.set(key, []);
        byTopic.get(key).push(q);
      }
      for (const [, list] of byTopic.entries()) {
        const chosen = shuffle(list).slice(0, targetCount);
        if (chosen.length < minQuestions) continue;
        const subj = chosen[0].subject;
        const chap = chosen[0].chapter;
        plans.push({
          testType: 'topic',
          title: `${exam.name} — ${chap} Topic Test`,
          subjectName: subj,
          topicName: chap,
          durationMinutes,
          questions: chosen,
        });
      }
      if (plans.length === 0) {
        throw new Error(
          `No chapters/topics met min-questions=${minQuestions} for "${exam.name}".`
        );
      }
    } else {
      if (!opts.chapter) {
        throw new Error(
          'For --type topic, specify --chapter "<Chapter Name>" or --auto-all.'
        );
      }
      const chapKey = normalizeTextKey(opts.chapter);
      const chosen = shuffle(
        pool.filter((q) => {
          if (normalizeTextKey(q.chapter) !== chapKey) return false;
          if (
            opts.subject &&
            normalizeTextKey(q.subject) !== normalizeTextKey(opts.subject)
          ) {
            return false;
          }
          return true;
        })
      ).slice(0, targetCount);

      if (chosen.length < minQuestions) {
        throw new Error(
          `Only ${chosen.length} eligible questions found for chapter "${opts.chapter}" (min-questions=${minQuestions}).`
        );
      }
      plans.push({
        testType: 'topic',
        title: opts.title || `${exam.name} — ${chosen[0].chapter} Topic Test`,
        subjectName: chosen[0].subject,
        topicName: chosen[0].chapter,
        durationMinutes,
        questions: chosen,
      });
    }
  }

  console.log('\n=== ReeMock Bank Test Assembler Summary ===');
  console.log(`Exam       : ${exam.name} (${exam.slug})`);
  console.log(`Mode       : ${opts.dryRun ? 'DRY RUN (no DB writes)' : 'LIVE CREATE'}`);
  console.log(`Pool Size  : ${pool.length} eligible question(s)`);
  console.log(`Test Plans : ${plans.length}`);

  for (const plan of plans) {
    const subjCounts = new Map();
    for (const q of plan.questions) {
      subjCounts.set(q.subject, (subjCounts.get(q.subject) || 0) + 1);
    }
    const breakdown = Array.from(subjCounts.entries())
      .map(([s, c]) => `${s}: ${c}`)
      .join(', ');

    if (opts.dryRun) {
      console.log(
        `\n[PLAN] "${plan.title}" (${plan.testType}) — ${plan.questions.length} Qs | ${plan.durationMinutes}m`
      );
      console.log(`       Sections: ${breakdown}`);
    } else {
      const created = await createAndLinkTest(db, exam, batchId, plan, opts);
      console.log(
        `\n[CREATED] "${created.title}" (${created.test_type}) — ${plan.questions.length} linked Qs`
      );
      console.log(`          ID: ${created.id} | URL: /test/${created.id}`);
      console.log(`          Sections: ${breakdown}`);
    }
  }
}

main().catch((err) => {
  console.error(`\n[build-tests-from-bank] ERROR: ${err.message}`);
  process.exit(1);
});
