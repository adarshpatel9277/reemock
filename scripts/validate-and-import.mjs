#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  createCliSupabase,
  ensureTargetExams,
  fetchExamsLookup,
  insertRowsWithColumnFallback,
  normalizeTextKey,
  updateRowWithColumnFallback,
  upsertQuestionExamMappings,
} from './supabase-cli.mjs';

const VALID_DIFFICULTIES = new Set(['easy', 'moderate', 'hard']);
const BATCH_SIZE = 50;

function printUsage() {
  console.log(`
Usage:
  node scripts/validate-and-import.mjs <batch-file.json> [options]

Options:
  --draft          Import valid questions as status="pending_review" instead of "published"
  --sync-mappings  Backfill rich fields & question_exam_map for existing questions in batch
  --dry-run        Validate JSON, check DB duplicates & exam slugs without inserting rows
  --help, -h       Show this help message
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let filePath = '';
  let isDraft = false;
  let syncMappings = false;
  let dryRun = false;
  let help = false;

  for (const arg of args) {
    if (arg === '--draft') {
      isDraft = true;
    } else if (arg === '--sync-mappings') {
      syncMappings = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (!arg.startsWith('-') && !filePath) {
      filePath = arg;
    } else {
      throw new Error(`Unknown or duplicate argument: ${arg}`);
    }
  }

  return { filePath, isDraft, syncMappings, dryRun, help };
}

function validateOptionsArray(raw, langLabel) {
  if (!Array.isArray(raw) || raw.length !== 4) {
    return {
      ok: false,
      error: `${langLabel} must be an array of exactly 4 options`,
    };
  }
  const trimmed = raw.map((opt) => String(opt ?? '').trim());
  if (trimmed.some((opt) => !opt)) {
    return {
      ok: false,
      error: `${langLabel} contains empty option text`,
    };
  }
  const uniqueKeys = new Set(trimmed.map(normalizeTextKey));
  if (uniqueKeys.size < 4) {
    return {
      ok: false,
      error: `${langLabel} contains duplicate option choices`,
    };
  }
  return { ok: true, values: trimmed };
}

function parseCorrectOptionStrict(value) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return -1;
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 && value <= 3 ? value : -1;
  }
  if (typeof value === 'string' && /^[0-3]$/.test(value.trim())) {
    return Number(value.trim());
  }
  return -1;
}

function validateQuestion(raw, index, examBySlug) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Question item must be a JSON object'] };
  }

  const questionEn = String(raw.question_en ?? '').trim();
  const questionHi = String(raw.question_hi ?? '').trim();
  if (!questionEn) errors.push('question_en is required');
  if (!questionHi) errors.push('question_hi is required');

  const optEnRes = validateOptionsArray(raw.options_en, 'options_en');
  if (!optEnRes.ok) errors.push(optEnRes.error);

  const optHiRes = validateOptionsArray(raw.options_hi, 'options_hi');
  if (!optHiRes.ok) errors.push(optHiRes.error);

  const correctOption = parseCorrectOptionStrict(raw.correct_option);
  if (correctOption < 0 || correctOption > 3) {
    errors.push('correct_option must be an integer 0..3');
  }

  const explanationEn = String(raw.explanation_en ?? '').trim();
  const explanationHi = String(raw.explanation_hi ?? '').trim();
  if (!explanationEn) errors.push('explanation_en is required');
  if (!explanationHi) errors.push('explanation_hi is required');

  const subjectName = String(
    raw.subject_name ?? raw.section ?? raw.section_name ?? ''
  ).trim();
  const chapterName = String(raw.chapter_name ?? '').trim();
  if (!subjectName) errors.push('subject_name is required');
  if (!chapterName) errors.push('chapter_name is required');

  const difficulty = String(raw.difficulty ?? '')
    .trim()
    .toLowerCase();
  if (!VALID_DIFFICULTIES.has(difficulty)) {
    errors.push('difficulty must be one of easy, moderate, hard');
  }

  const rawSlugs = Array.isArray(raw.exam_slugs)
    ? Array.from(
        new Set(
          raw.exam_slugs
            .map((s) => String(s ?? '').trim().toLowerCase())
            .filter(Boolean)
        )
      )
    : [];

  if (rawSlugs.length === 0) {
    errors.push('exam_slugs must be a non-empty array of exam slugs');
  }

  const unknownSlugs = rawSlugs.filter((slug) => !examBySlug.has(slug));
  if (unknownSlugs.length > 0) {
    errors.push(`unknown exam_slugs: ${unknownSlugs.join(', ')}`);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const optionalClean = (val) => {
    const s = String(val ?? '').trim();
    return s || null;
  };

  const subtopic = optionalClean(raw.topic_name || raw.subtopic);
  const estSec = Number(raw.est_time_sec ?? raw.estimated_seconds);
  const rawAuth = String(
    raw.authenticity_type ?? raw.pyq_authenticity ?? ''
  )
    .trim()
    .toLowerCase();

  return {
    ok: true,
    normalizedKey: normalizeTextKey(questionEn),
    examSlugs: rawSlugs,
    examIds: rawSlugs.map((slug) => examBySlug.get(slug).id),
    row: {
      test_id: null,
      section_name: subjectName,
      subject: subjectName,
      chapter_name: chapterName,
      topic: chapterName,
      topic_name: subtopic,
      subtopic,
      question_order: Number(raw.question_order) > 0 ? Number(raw.question_order) : index + 1,
      question_en: questionEn,
      question_hi: questionHi,
      options_en: optEnRes.values,
      options_hi: optHiRes.values,
      correct_option: correctOption,
      explanation_en: explanationEn,
      explanation_hi: explanationHi,
      difficulty,
      passage_en: optionalClean(raw.passage_en),
      passage_hi: optionalClean(raw.passage_hi),
      shortcut_en: optionalClean(raw.shortcut_en),
      shortcut_hi: optionalClean(raw.shortcut_hi),
      formula: optionalClean(raw.formula_text ?? raw.formula),
      common_mistake_en: optionalClean(raw.common_mistake_en),
      common_mistake_hi: optionalClean(raw.common_mistake_hi),
      estimated_seconds:
        Number.isFinite(estSec) && estSec >= 5 ? Math.round(estSec) : null,
      image_url: optionalClean(raw.image_url),
      video_solution_url: optionalClean(raw.video_solution_url),
      tags: Array.isArray(raw.tags)
        ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
        : [],
      is_pyq: Boolean(raw.is_pyq),
      pyq_year: raw.pyq_year ? Number(raw.pyq_year) || null : null,
      pyq_stage: optionalClean(raw.pyq_stage),
      pyq_shift: optionalClean(raw.pyq_shift),
      pyq_authenticity:
        rawAuth === 'pyq_pattern' || rawAuth === 'pattern_practice'
          ? 'pattern_practice'
          : 'verified_official',
    },
  };
}

async function fetchExistingQuestionIndex(db) {
  const idByKey = new Map();
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await db
      .from('questions')
      .select('id, question_en')
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Failed reading existing questions: ${error.message}`);
    }
    const rows = data ?? [];
    for (const row of rows) {
      const k = normalizeTextKey(row.question_en);
      if (k && !idByKey.has(k)) idByKey.set(k, row.id);
    }
    if (rows.length < pageSize) break;
  }
  return idByKey;
}

function appendContentProgress(projectRoot, stats) {
  const progressPath = path.resolve(projectRoot, 'CONTENT_PROGRESS.md');
  const timestamp = new Date().toISOString();
  const header = `# ReeMock Content Production Progress

| Timestamp (UTC) | Batch File | Mode | Total | Valid | Invalid | Duplicates Skipped | Inserted | Mapped Exams |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
`;

  if (!fs.existsSync(progressPath)) {
    fs.writeFileSync(progressPath, header, 'utf8');
  }

  const slugSummary =
    stats.mappedSlugs.length > 0
      ? stats.mappedSlugs.map((s) => `\`${s}\``).join(', ')
      : 'None';
  const row = `| ${timestamp} | \`${stats.batchRelativePath}\` | \`${stats.targetStatus}\` | ${stats.total} | ${stats.validCount} | ${stats.invalidCount} | ${stats.duplicatesSkipped} | ${stats.insertedCount} | ${stats.mappedExamLinks} links (${slugSummary}) |\n`;

  fs.appendFileSync(progressPath, row, 'utf8');
}

async function main() {
  const { filePath, isDraft, syncMappings, dryRun, help } = parseArgs(
    process.argv
  );
  if (help) {
    printUsage();
    process.exit(0);
  }
  if (!filePath) {
    printUsage();
    throw new Error('Missing JSON batch file path argument.');
  }

  const projectRoot = process.cwd();
  const resolvedBatchPath = path.resolve(projectRoot, filePath);
  if (!fs.existsSync(resolvedBatchPath)) {
    throw new Error(`Batch file not found: ${resolvedBatchPath}`);
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(fs.readFileSync(resolvedBatchPath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON in "${filePath}": ${err.message}`);
  }

  const items = Array.isArray(parsedJson)
    ? parsedJson
    : Array.isArray(parsedJson?.questions)
      ? parsedJson.questions
      : null;

  if (!items || items.length === 0) {
    throw new Error(
      'JSON batch must be a non-empty array or an object with a non-empty "questions" array.'
    );
  }

  const db = createCliSupabase(projectRoot);
  await ensureTargetExams(db);
  const targetStatus = isDraft ? 'pending_review' : 'published';

  const [{ bySlug: examBySlug }, existingIdByKey] = await Promise.all([
    fetchExamsLookup(db),
    fetchExistingQuestionIndex(db),
  ]);

  const invalidRows = [];
  const validRows = [];
  for (let i = 0; i < items.length; i += 1) {
    const res = validateQuestion(items[i], i, examBySlug);
    if (!res.ok) {
      invalidRows.push({ index: i, errors: res.errors });
    } else {
      validRows.push({ index: i, ...res });
    }
  }

  let duplicatesSkipped = 0;
  let syncedExisting = 0;
  const toInsert = [];
  const toSync = [];
  const seenBatchKeys = new Set();

  for (const item of validRows) {
    const existingId = existingIdByKey.get(item.normalizedKey);
    if (existingId || seenBatchKeys.has(item.normalizedKey)) {
      duplicatesSkipped += 1;
      if (syncMappings && existingId && !seenBatchKeys.has(item.normalizedKey)) {
        toSync.push({ ...item, existingId });
      }
      seenBatchKeys.add(item.normalizedKey);
      continue;
    }
    seenBatchKeys.add(item.normalizedKey);
    toInsert.push({
      ...item,
      row: {
        ...item.row,
        status: targetStatus,
      },
    });
  }

  let insertedCount = 0;
  let mappedExamLinks = 0;
  const mappingWarnings = new Set();
  const perSlugCounts = new Map();

  if (!dryRun && toInsert.length > 0) {
    for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
      const slice = toInsert.slice(i, i + BATCH_SIZE);
      const dbRows = slice.map((item) => item.row);

      const { data: insertedRows, error: insertError } =
        await insertRowsWithColumnFallback(db, 'questions', dbRows, 'id');

      if (insertError) {
        throw new Error(
          `Batch insert failed at offset ${i}: ${insertError.message}`
        );
      }

      const returned = insertedRows ?? [];
      insertedCount += returned.length;

      const mapPairs = [];
      for (let j = 0; j < returned.length; j += 1) {
        const qId = returned[j]?.id;
        const sourceItem = slice[j];
        if (!qId || !sourceItem) continue;

        for (let k = 0; k < sourceItem.examIds.length; k += 1) {
          const examId = sourceItem.examIds[k];
          const slug = sourceItem.examSlugs[k];
          mapPairs.push({ question_id: qId, exam_id: examId });
          perSlugCounts.set(slug, (perSlugCounts.get(slug) || 0) + 1);
        }
      }

      const mapRes = await upsertQuestionExamMappings(db, mapPairs);
      mappedExamLinks += mapRes.mappedPairs;
      if (mapRes.warning) mappingWarnings.add(mapRes.warning);
    }
  } else if (dryRun) {
    for (const item of toInsert) {
      for (const slug of item.examSlugs) {
        perSlugCounts.set(slug, (perSlugCounts.get(slug) || 0) + 1);
        mappedExamLinks += 1;
      }
    }
  }

  if (!dryRun && syncMappings && toSync.length > 0) {
    const syncPairs = [];
    for (const item of toSync) {
      await updateRowWithColumnFallback(db, 'questions', item.existingId, {
        ...item.row,
        status: targetStatus,
      });
      syncedExisting += 1;
      for (let k = 0; k < item.examIds.length; k += 1) {
        syncPairs.push({
          question_id: item.existingId,
          exam_id: item.examIds[k],
        });
        const slug = item.examSlugs[k];
        perSlugCounts.set(slug, (perSlugCounts.get(slug) || 0) + 1);
      }
    }
    const syncRes = await upsertQuestionExamMappings(db, syncPairs);
    mappedExamLinks += syncRes.mappedPairs;
    if (syncRes.warning) mappingWarnings.add(syncRes.warning);
  }

  const mappedSlugs = Array.from(perSlugCounts.keys()).sort();
  const relPath = path.relative(projectRoot, resolvedBatchPath).replace(/\\/g, '/');

  console.log('\n=== ReeMock Question Batch Import Summary ===');
  console.log(`Batch File         : ${relPath}`);
  console.log(`Mode               : ${dryRun ? 'DRY RUN (no DB writes)' : `LIVE INSERT (${targetStatus})`}`);
  console.log(`Total              : ${items.length}`);
  console.log(`Valid              : ${validRows.length}`);
  console.log(`Invalid            : ${invalidRows.length}`);
  console.log(`Duplicates Skipped : ${duplicatesSkipped}`);
  console.log(`Inserted           : ${insertedCount}`);
  if (syncedExisting > 0) {
    console.log(`Synced Existing    : ${syncedExisting}`);
  }
  console.log(
    `Mapped Exams       : ${mappedSlugs.length} exam(s), ${mappedExamLinks} mapping row(s)`
  );

  if (perSlugCounts.size > 0) {
    console.log('\nMappings by Exam Slug:');
    for (const [slug, count] of perSlugCounts.entries()) {
      console.log(`  - ${slug}: ${count} question(s)`);
    }
  }

  if (invalidRows.length > 0) {
    console.log('\nValidation Errors (first 25):');
    for (const bad of invalidRows.slice(0, 25)) {
      console.log(`  [Index ${bad.index}] ${bad.errors.join('; ')}`);
    }
    if (invalidRows.length > 25) {
      console.log(`  ... and ${invalidRows.length - 25} more invalid row(s).`);
    }
  }

  for (const warn of mappingWarnings) {
    console.warn(`\nWARNING: ${warn}`);
  }

  if (!dryRun) {
    appendContentProgress(projectRoot, {
      batchRelativePath: relPath,
      targetStatus,
      total: items.length,
      validCount: validRows.length,
      invalidCount: invalidRows.length,
      duplicatesSkipped,
      insertedCount,
      mappedExamLinks,
      mappedSlugs,
    });
    console.log('\nUpdated CONTENT_PROGRESS.md');
  }
}

main().catch((err) => {
  console.error(`\n[validate-and-import] ERROR: ${err.message}`);
  process.exit(1);
});
