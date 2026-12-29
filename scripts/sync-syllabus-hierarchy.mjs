import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const DATA_PATH = path.join(ROOT, 'src', 'data', 'syllabus-hierarchy.json');
const SQL_OUT_PATH = path.join(ROOT, 'scripts', 'sync-syllabus-hierarchy.sql');

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const key = match[1];
    if (process.env[key]) continue;
    process.env[key] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlJson(val) {
  return `${sqlStr(JSON.stringify(val ?? []))}::jsonb`;
}

function generateSql(hierarchy) {
  const lines = [
    '-- Idempotent syllabus hierarchy sync generated from src/data/syllabus-hierarchy.json',
    '-- Safe to re-run: preserves existing categories, exams, subjects, and linked mock tests.',
    'begin;',
    '',
  ];

  for (const cat of hierarchy.categories) {
    lines.push(
      `-- Category: ${cat.name} (${cat.slug})`,
      `insert into public.exam_categories (name, slug, display_order)`,
      `select ${sqlStr(cat.name)}, ${sqlStr(cat.slug)}, ${Number(cat.display_order) || 1}`,
      `where not exists (select 1 from public.exam_categories where slug = ${sqlStr(cat.slug)});`,
      ''
    );

    for (const exam of cat.exams) {
      lines.push(
        `insert into public.exams (category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json)`,
        `select c.id, ${sqlStr(exam.name)}, ${sqlStr(exam.slug)}, ${sqlStr(exam.description)}, true, ${sqlStr(exam.official_source_url)}, ${sqlJson(exam.stages_json)}, ${sqlJson(exam.pattern_json)}, ${sqlJson(exam.syllabus_json)}`,
        `from public.exam_categories c`,
        `where c.slug = ${sqlStr(cat.slug)}`,
        `  and not exists (select 1 from public.exams e where e.slug = ${sqlStr(exam.slug)});`,
        `update public.exams`,
        `set`,
        `  syllabus_json = case when syllabus_json is null or syllabus_json = '[]'::jsonb then ${sqlJson(exam.syllabus_json)} else syllabus_json end,`,
        `  stages_json = case when stages_json is null or stages_json = '[]'::jsonb then ${sqlJson(exam.stages_json)} else stages_json end,`,
        `  official_source_url = coalesce(nullif(official_source_url, ''), ${sqlStr(exam.official_source_url)}),`,
        `  description = coalesce(nullif(description, ''), ${sqlStr(exam.description)})`,
        `where slug = ${sqlStr(exam.slug)};`,
        ''
      );

      for (const subj of exam.subjects || []) {
        lines.push(
          `insert into public.exam_subjects (exam_id, name, slug, question_count, max_marks, sort_order)`,
          `select e.id, ${sqlStr(subj.name)}, ${sqlStr(subj.slug)}, ${Number(subj.question_count) || 25}, ${Number(subj.max_marks) || 50}, ${Number(subj.sort_order) || 1}`,
          `from public.exams e`,
          `where e.slug = ${sqlStr(exam.slug)}`,
          `  and not exists (`,
          `    select 1 from public.exam_subjects s`,
          `    where s.exam_id = e.id and (s.slug = ${sqlStr(subj.slug)} or lower(s.name) = lower(${sqlStr(subj.name)}))`,
          `  );`
        );
      }
      lines.push('');
    }
  }

  lines.push('commit;', '');
  return lines.join('\n');
}

async function run() {
  loadEnvLocal();
  const hierarchy = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

  // Always write fresh idempotent SQL fallback matching the JSON source of truth.
  const sql = generateSql(hierarchy);
  fs.writeFileSync(SQL_OUT_PATH, sql, 'utf8');
  console.log(`Wrote SQL fallback: ${SQL_OUT_PATH}`);

  if (process.argv.includes('--sql-only')) return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.log('SUPABASE_SERVICE_ROLE_KEY missing; run scripts/sync-syllabus-hierarchy.sql manually.');
    process.exitCode = 0;
    return;
  }

  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const stats = {
    categoriesInserted: 0,
    categoriesSkipped: 0,
    examsInserted: 0,
    examsUpdatedMeta: 0,
    examsSkipped: 0,
    subjectsInserted: 0,
    subjectsSkipped: 0,
  };

  // Load existing rows once (minimal queries, zero loops).
  const [catRes, examRes, subjRes] = await Promise.all([
    db.from('exam_categories').select('id, name, slug, display_order'),
    db
      .from('exams')
      .select('id, category_id, name, slug, description, official_source_url, stages_json, syllabus_json, pattern_json, is_active'),
    db.from('exam_subjects').select('id, exam_id, name, slug'),
  ]);

  if (catRes.error || examRes.error || subjRes.error) {
    throw new Error(
      catRes.error?.message || examRes.error?.message || subjRes.error?.message
    );
  }

  const catBySlug = new Map((catRes.data ?? []).map((c) => [c.slug, c]));
  const examBySlug = new Map((examRes.data ?? []).map((e) => [e.slug, e]));
  const subjKeysByExam = new Map();
  for (const s of subjRes.data ?? []) {
    if (!subjKeysByExam.has(s.exam_id)) subjKeysByExam.set(s.exam_id, new Set());
    const set = subjKeysByExam.get(s.exam_id);
    set.add(`slug:${String(s.slug || '').toLowerCase()}`);
    set.add(`name:${String(s.name || '').trim().toLowerCase()}`);
  }

  for (const cat of hierarchy.categories) {
    let catRow = catBySlug.get(cat.slug);
    if (!catRow) {
      const { data, error } = await db
        .from('exam_categories')
        .insert({
          name: cat.name,
          slug: cat.slug,
          display_order: Number(cat.display_order) || 1,
        })
        .select('id, name, slug, display_order')
        .single();
      if (error) throw new Error(`Category ${cat.slug}: ${error.message}`);
      catRow = data;
      catBySlug.set(cat.slug, catRow);
      stats.categoriesInserted += 1;
    } else {
      stats.categoriesSkipped += 1;
    }

    for (const exam of cat.exams) {
      let examRow = examBySlug.get(exam.slug);
      if (!examRow) {
        const { data, error } = await db
          .from('exams')
          .insert({
            category_id: catRow.id,
            name: exam.name,
            slug: exam.slug,
            description: exam.description || null,
            is_active: true,
            official_source_url: exam.official_source_url || null,
            stages_json: Array.isArray(exam.stages_json) ? exam.stages_json : [],
            pattern_json: exam.pattern_json || {},
            syllabus_json: Array.isArray(exam.syllabus_json) ? exam.syllabus_json : [],
          })
          .select('id, category_id, name, slug')
          .single();
        if (error) throw new Error(`Exam ${exam.slug}: ${error.message}`);
        examRow = data;
        examBySlug.set(exam.slug, examRow);
        stats.examsInserted += 1;
      } else {
        // Fill ONLY empty syllabus/stages/official_source_url/description; never overwrite existing values.
        const patch = {};
        if (
          (!Array.isArray(examRow.syllabus_json) || examRow.syllabus_json.length === 0) &&
          Array.isArray(exam.syllabus_json) &&
          exam.syllabus_json.length > 0
        ) {
          patch.syllabus_json = exam.syllabus_json;
        }
        if (
          (!Array.isArray(examRow.stages_json) || examRow.stages_json.length === 0) &&
          Array.isArray(exam.stages_json) &&
          exam.stages_json.length > 0
        ) {
          patch.stages_json = exam.stages_json;
        }
        if (!examRow.official_source_url && exam.official_source_url) {
          patch.official_source_url = exam.official_source_url;
        }
        if (!examRow.description && exam.description) {
          patch.description = exam.description;
        }

        if (Object.keys(patch).length > 0) {
          const { error } = await db.from('exams').update(patch).eq('id', examRow.id);
          if (error) throw new Error(`Exam update ${exam.slug}: ${error.message}`);
          stats.examsUpdatedMeta += 1;
        } else {
          stats.examsSkipped += 1;
        }
      }

      if (!subjKeysByExam.has(examRow.id)) {
        subjKeysByExam.set(examRow.id, new Set());
      }
      const existingSubjKeys = subjKeysByExam.get(examRow.id);

      const newSubjects = [];
      for (const subj of exam.subjects || []) {
        const slugKey = `slug:${String(subj.slug || '').toLowerCase()}`;
        const nameKey = `name:${String(subj.name || '').trim().toLowerCase()}`;
        if (existingSubjKeys.has(slugKey) || existingSubjKeys.has(nameKey)) {
          stats.subjectsSkipped += 1;
          continue;
        }
        existingSubjKeys.add(slugKey);
        existingSubjKeys.add(nameKey);
        newSubjects.push({
          exam_id: examRow.id,
          name: subj.name,
          slug: subj.slug,
          question_count: Number(subj.question_count) || 25,
          max_marks: Number(subj.max_marks) || 50,
          sort_order: Number(subj.sort_order) || 1,
        });
      }

      if (newSubjects.length > 0) {
        const { error } = await db.from('exam_subjects').insert(newSubjects);
        if (error) throw new Error(`Subjects for ${exam.slug}: ${error.message}`);
        stats.subjectsInserted += newSubjects.length;
      }
    }
  }

  console.log('Sync complete:', JSON.stringify(stats, null, 2));
}

run().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exit(1);
});
