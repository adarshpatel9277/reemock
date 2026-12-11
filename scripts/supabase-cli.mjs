import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

/**
 * Parses `.env.local` in `projectRoot` without overwriting existing env vars.
 */
export function loadEnvLocal(projectRoot = process.cwd()) {
  const envPath = path.resolve(projectRoot, '.env.local');
  if (!fs.existsSync(envPath)) return false;

  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
  return true;
}

/**
 * Creates a server-side Supabase admin client using `.env.local` credentials.
 */
export function createCliSupabase(projectRoot = process.cwd()) {
  loadEnvLocal(projectRoot);
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url || url.includes('your-project') || url.includes('placeholder')) {
    throw new Error(
      'Missing or placeholder NEXT_PUBLIC_SUPABASE_URL in .env.local.'
    );
  }
  if (
    !serviceKey ||
    serviceKey.includes('your_service_role_key') ||
    serviceKey.includes('placeholder')
  ) {
    throw new Error(
      'Missing or placeholder SUPABASE_SERVICE_ROLE_KEY in .env.local.'
    );
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function normalizeTextKey(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function extractMissingColumnName(message) {
  const msg = String(message || '');
  const pgMatch = msg.match(
    /column\s+"?([a-zA-Z0-9_]+)"?\s+of\s+relation|column\s+"?([a-zA-Z0-9_]+)"?\s+does\s+not\s+exist/i
  );
  if (pgMatch) return pgMatch[1] || pgMatch[2] || null;
  const cacheMatch = msg.match(
    /Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i
  );
  if (cacheMatch) return cacheMatch[1] || null;
  return null;
}

/**
 * Inserts rows in one batch while safely stripping unmigrated optional columns if needed.
 */
export async function insertRowsWithColumnFallback(
  db,
  table,
  rows,
  selectCols = 'id'
) {
  let payloadRows = rows.map((r) => ({ ...r }));
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const query = db.from(table).insert(payloadRows);
    const res = selectCols ? await query.select(selectCols) : await query;
    if (!res.error) return res;

    const badCol = extractMissingColumnName(res.error.message);
    if (badCol) {
      payloadRows = payloadRows.map((row) => {
        const next = { ...row };
        delete next[badCol];
        return next;
      });
      continue;
    }
    return res;
  }
  return {
    data: null,
    error: { message: `Insert into "${table}" failed after schema column retries.` },
  };
}

/**
 * Updates a single row while safely stripping unmigrated optional columns if needed.
 */
export async function updateRowWithColumnFallback(db, table, id, row) {
  const payload = { ...row };
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (Object.keys(payload).length === 0) return { error: null };
    const res = await db.from(table).update(payload).eq('id', id);
    if (!res.error) return res;

    const badCol = extractMissingColumnName(res.error.message);
    if (badCol && Object.prototype.hasOwnProperty.call(payload, badCol)) {
      delete payload[badCol];
      continue;
    }
    return res;
  }
  return {
    error: { message: `Update on "${table}" failed after schema column retries.` },
  };
}

/**
 * Inserts a single row while safely stripping unmigrated optional columns if needed.
 */
export async function insertSingleWithColumnFallback(
  db,
  table,
  row,
  selectCols = '*'
) {
  const res = await insertRowsWithColumnFallback(db, table, [row], selectCols);
  if (res.error) return { data: null, error: res.error };
  return { data: res.data?.[0] ?? null, error: null };
}

/**
 * Upserts `{ question_id, exam_id }` pairs into `question_exam_map` (#17).
 */
export async function upsertQuestionExamMappings(db, pairs) {
  if (!pairs || pairs.length === 0) return { mappedPairs: 0, warning: null };

  const deduped = [];
  const seen = new Set();
  for (const p of pairs) {
    if (!p?.question_id || !p?.exam_id) continue;
    const key = `${p.question_id}::${p.exam_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push({ question_id: p.question_id, exam_id: p.exam_id });
  }

  let mappedPairs = 0;
  for (let i = 0; i < deduped.length; i += 200) {
    const chunk = deduped.slice(i, i + 200);
    const { error } = await db
      .from('question_exam_map')
      .upsert(chunk, { onConflict: 'question_id,exam_id', ignoreDuplicates: true });

    if (error) {
      return {
        mappedPairs,
        warning: `question_exam_map upsert failed (${error.message}). Run supabase/migrations/20261211_pro_24_upgrade.sql in Supabase SQL Editor if the table is missing.`,
      };
    }
    mappedPairs += chunk.length;
  }

  return { mappedPairs, warning: null };
}

/**
 * Ensures the 5 core target exam slugs (`ssc-cgl`, `ssc-chsl`, `rrb-ntpc`, `up-police`, `upsssc-pet`)
 * exist in `public.exams` without modifying existing records.
 */
export async function ensureTargetExams(db) {
  const TARGET_EXAMS = [
    { slug: 'ssc-cgl', name: 'SSC CGL', catSlug: 'ssc', catName: 'SSC' },
    { slug: 'ssc-chsl', name: 'SSC CHSL', catSlug: 'ssc', catName: 'SSC' },
    { slug: 'rrb-ntpc', name: 'RRB NTPC', catSlug: 'railways', catName: 'Railways' },
    { slug: 'up-police', name: 'UP Police Constable', catSlug: 'police', catName: 'Police' },
    { slug: 'upsssc-pet', name: 'UPSSSC PET', catSlug: 'upsc-state-psc', catName: 'UPSC & State PSC' },
  ];

  const { data: existingExams, error: exErr } = await db
    .from('exams')
    .select('id, slug');
  if (exErr) return;

  const existingSlugs = new Set(
    (existingExams ?? []).map((e) => String(e.slug || '').trim().toLowerCase())
  );
  const missing = TARGET_EXAMS.filter((t) => !existingSlugs.has(t.slug));
  if (missing.length === 0) return;

  const { data: cats } = await db
    .from('exam_categories')
    .select('id, slug, name');
  const catBySlug = new Map(
    (cats ?? []).map((c) => [String(c.slug || '').trim().toLowerCase(), c.id])
  );

  for (const item of missing) {
    let categoryId = catBySlug.get(item.catSlug) ?? null;
    if (!categoryId) {
      const { data: createdCat } = await db
        .from('exam_categories')
        .insert({ name: item.catName, slug: item.catSlug, display_order: 50 })
        .select('id')
        .maybeSingle();
      if (createdCat?.id) {
        categoryId = createdCat.id;
        catBySlug.set(item.catSlug, categoryId);
      }
    }

    await db.from('exams').upsert(
      {
        name: item.name,
        slug: item.slug,
        category_id: categoryId,
        is_active: true,
      },
      { onConflict: 'slug', ignoreDuplicates: true }
    );
  }
}

/**
 * Fetches all rows from `public.exams` keyed by lowercased slug.
 */
export async function fetchExamsLookup(db) {
  const { data, error } = await db
    .from('exams')
    .select('id, name, slug, is_active')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch exams: ${error.message}`);
  }

  const bySlug = new Map();
  for (const exam of data ?? []) {
    if (exam?.slug) {
      bySlug.set(String(exam.slug).trim().toLowerCase(), exam);
    }
  }
  return { exams: data ?? [], bySlug };
}
