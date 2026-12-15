#!/usr/bin/env node
import {
  createCliSupabase,
  fetchExamsLookup,
  normalizeTextKey,
  upsertQuestionExamMappings,
} from './supabase-cli.mjs';

async function fetchAllPublishedQuestions(db) {
  const out = [];
  let from = 0;
  while (true) {
    const { data, error } = await db
      .from('questions')
      .select('id, section_name, chapter_name, topic_name, status')
      .eq('status', 'published')
      .order('created_at', { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(`Failed to fetch questions: ${error.message}`);
    if (!data || data.length === 0) break;
    out.push(...data);
    if (data.length < 1000) break;
    from += 1000;
  }
  return out;
}

async function main() {
  const db = createCliSupabase();
  const { bySlug } = await fetchExamsLookup(db);
  const questions = await fetchAllPublishedQuestions(db);

  const pairs = [];
  const summaryByExam = {};

  function addByRule(examSlug, predicate, limit = Infinity) {
    const exam = bySlug.get(examSlug);
    if (!exam) return;
    let added = 0;
    for (const q of questions) {
      if (added >= limit) break;
      if (predicate(q)) {
        pairs.push({ question_id: q.id, exam_id: exam.id });
        summaryByExam[examSlug] = (summaryByExam[examSlug] || 0) + 1;
        added += 1;
      }
    }
  }

  const sec = (q) => normalizeTextKey(q.section_name);
  const ch = (q) => normalizeTextKey(q.chapter_name);

  // 1. ssc-gd: add Hindi & English language pools (optional Hindi/English in 80-Q pattern)
  addByRule('ssc-gd', (q) => sec(q) === 'general hindi', 100);
  addByRule('ssc-gd', (q) => sec(q) === 'english language' || sec(q) === 'english comprehension', 100);

  // 2. ssc-cpo: add Reasoning, GK/GA, and English Language (supports Paper I 100Q + Paper II 160Q w/ 100 English)
  addByRule('ssc-cpo', (q) => sec(q) === 'reasoning ability' || sec(q) === 'general intelligence & reasoning', 150);
  addByRule('ssc-cpo', (q) => sec(q) === 'general knowledge' || sec(q) === 'general awareness', 150);
  addByRule('ssc-cpo', (q) => sec(q) === 'english language', 50);

  // 3. upsc-cse-prelims: enrich GS-I & CSAT-II pools
  addByRule('upsc-cse-prelims', (q) => sec(q) === 'general economy' || sec(q) === 'general awareness' || sec(q) === 'general science', 60);
  addByRule('upsc-cse-prelims', (q) => sec(q) === 'quantitative aptitude', 80);
  addByRule('upsc-cse-prelims', (q) => sec(q) === 'reasoning ability', 80);
  addByRule('upsc-cse-prelims', (q) => sec(q) === 'english comprehension', 80);

  // 4. upsssc-lekhpal: add Computer & IT pool (15 Qs in revised 2026) + extra GS (NO pure Quant)
  addByRule(
    'upsssc-lekhpal',
    (q) => sec(q) === 'computer awareness' || sec(q) === 'computer knowledge' || sec(q) === 'computer science',
    180
  );
  addByRule('upsssc-lekhpal', (q) => sec(q) === 'general awareness' || sec(q) === 'static gk & science tech', 100);

  // 5. up-tgt-pgt: add 30-Q Compulsory GS pool
  addByRule(
    'up-tgt-pgt',
    (q) =>
      sec(q) === 'general knowledge' ||
      sec(q) === 'general awareness' ||
      sec(q) === 'general studies & up gk' ||
      sec(q) === 'static gk & science tech',
    150
  );

  // 6. ctet: ensure English Language II + basic Math/Science content for full 150-Q assembly
  addByRule('ctet', (q) => sec(q) === 'english language' || sec(q) === 'english comprehension', 60);
  addByRule('ctet', (q) => sec(q) === 'general science', 60);
  addByRule('ctet', (q) => sec(q) === 'quantitative aptitude', 60);

  // 7. neet-ug: ensure all Physics & Biology/Chem chapters are mapped
  addByRule(
    'neet-ug',
    (q) =>
      sec(q) === 'physics' ||
      sec(q) === 'physics & applied mechanics' ||
      ch(q).includes('b.sc. — physics') ||
      ch(q).includes('physics'),
    150
  );
  addByRule(
    'neet-ug',
    (q) =>
      sec(q) === 'biology' ||
      sec(q) === 'chemistry' ||
      ch(q).includes('b.sc. — chemistry') ||
      ch(q).includes('botany') ||
      ch(q).includes('zoology') ||
      ch(q).includes('biology'),
    200
  );

  // 8. jee-main: include Higher Math chapters cleanly
  addByRule(
    'jee-main',
    (q) =>
      ch(q).includes('calculus') ||
      ch(q).includes('linear algebra') ||
      ch(q).includes('quantum mechanics') ||
      ch(q).includes('physical chemistry'),
    120
  );

  // 9. uppsc-pcs: add CSAT II pools (Quant, Reasoning, Hindi, Comprehension)
  addByRule('uppsc-pcs', (q) => sec(q) === 'quantitative aptitude', 60);
  addByRule('uppsc-pcs', (q) => sec(q) === 'reasoning ability', 60);
  addByRule('uppsc-pcs', (q) => sec(q) === 'general hindi', 60);
  addByRule('uppsc-pcs', (q) => sec(q) === 'english comprehension', 50);

  // 10. ibps-po-prelims & sbi-po-prelims: add English Language 50
  addByRule('ibps-po-prelims', (q) => sec(q) === 'english language', 50);
  addByRule('sbi-po-prelims', (q) => sec(q) === 'english language', 50);

  // 11. gate-2026: add General Aptitude & Core CS Architecture/DBMS chapters
  addByRule(
    'gate-2026',
    (q) =>
      sec(q) === 'general intelligence & reasoning' ||
      ch(q).includes('dbms') ||
      ch(q).includes('computer architecture') ||
      ch(q).includes('cloud computing') ||
      ch(q).includes('operating system') ||
      ch(q).includes('data structures') ||
      ch(q).includes('automata'),
    150
  );

  const res = await upsertQuestionExamMappings(db, pairs);
  if (res.warning) {
    console.warn('Warning:', res.warning);
  }
  console.log(`Processed ${pairs.length} candidate exam mappings (${res.mappedPairs} deduped upserts sent).`);
  console.log('Target rules matched by exam:', summaryByExam);
}

main().catch((err) => {
  console.error('Cross-mapping failed:', err.message);
  process.exitCode = 1;
});
