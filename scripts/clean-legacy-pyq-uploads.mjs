import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  const result = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    result[key] = val;
  }
  return result;
}

async function listAllFilesInBucket(admin, bucket, prefix = '') {
  const paths = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const { data, error } = await admin.storage
      .from(bucket)
      .list(prefix, { limit, offset });

    if (error || !Array.isArray(data) || data.length === 0) break;

    for (const item of data) {
      if (!item?.name) continue;
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        const nested = await listAllFilesInBucket(admin, bucket, fullPath);
        paths.push(...nested);
      } else {
        paths.push(fullPath);
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return paths;
}

async function main() {
  const env = { ...loadEnvLocal(), ...process.env };
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local'
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Delete legacy rows from PDF / study material tables ONLY
  //    (Never touches public.questions, question_exam_map, mock_tests, or mock_test_questions)
  for (const table of ['pyq_materials', 'pyq_papers', 'study_materials']) {
    const { count: beforeCount, error: checkErr } = await admin
      .from(table)
      .select('id', { count: 'exact', head: true });

    if (checkErr) {
      console.log(`[skip] table "${table}" not accessible: ${checkErr.message}`);
      continue;
    }

    if ((beforeCount ?? 0) === 0) {
      console.log(`[ok] table "${table}" already has 0 rows.`);
      continue;
    }

    const { error: delErr } = await admin
      .from(table)
      .delete()
      .not('id', 'is', null);

    if (delErr) {
      console.error(`[error] deleting "${table}": ${delErr.message}`);
    } else {
      console.log(`[cleaned] deleted ${beforeCount} rows from "${table}".`);
    }
  }

  // 2. Empty all uploaded PDF files in the "pyq-pdfs" storage bucket
  const { data: buckets, error: bucketErr } = await admin.storage.listBuckets();
  if (bucketErr) {
    console.error(`[error] listBuckets: ${bucketErr.message}`);
  } else if ((buckets ?? []).some((b) => b.name === 'pyq-pdfs')) {
    const filePaths = await listAllFilesInBucket(admin, 'pyq-pdfs');
    console.log(`[info] found ${filePaths.length} file(s) in "pyq-pdfs" bucket.`);

    for (let i = 0; i < filePaths.length; i += 100) {
      const chunk = filePaths.slice(i, i + 100);
      const { error: remErr } = await admin.storage
        .from('pyq-pdfs')
        .remove(chunk);
      if (remErr) {
        console.error(`[error] removing storage batch: ${remErr.message}`);
      } else {
        console.log(`[cleaned] removed ${chunk.length} file(s) from "pyq-pdfs".`);
      }
    }
  } else {
    console.log('[ok] storage bucket "pyq-pdfs" does not exist.');
  }

  // 3. Verify core question-based tables remain intact
  const [{ count: mockCount }, { count: pyqMockCount }, { count: qCount }] =
    await Promise.all([
      admin.from('mock_tests').select('id', { count: 'exact', head: true }),
      admin
        .from('mock_tests')
        .select('id', { count: 'exact', head: true })
        .eq('test_type', 'pyq_mock'),
      admin.from('questions').select('id', { count: 'exact', head: true }),
    ]);

  console.log(
    `[verified intact] mock_tests=${mockCount ?? 0}, pyq_mock=${pyqMockCount ?? 0}, questions=${qCount ?? 0}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
