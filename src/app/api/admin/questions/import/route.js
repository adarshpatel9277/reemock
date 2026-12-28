import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { extractMissingColumnName } from '@/lib/dbSafe';
import { bulkAddQuestionExamMappings } from '@/lib/questionSharing';
import { canPublishQuestions } from '@/lib/rbac';
import { logAdminAction } from '@/lib/auditLog';

async function insertChunkWithColumnFallback(db, chunk) {
  let payloadRows = chunk.map((r) => ({ ...r }));
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const res = await db.from('questions').insert(payloadRows).select('id');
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
  return { data: null, error: { message: 'Bulk insert failed after schema retry' } };
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    const examIds = Array.isArray(body?.examIds) ? body.examIds : [];
    const defaultSubject = String(body?.defaultSubject || '').trim();
    const defaultTopic = String(body?.defaultTopic || '').trim();
    const skipDuplicates = body?.skipDuplicates !== false;

    const requestedStatus = String(body?.targetStatus || '').toLowerCase();
    const targetStatus = canPublishQuestions(auth.normalizedRole)
      ? ['published', 'approved', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'published'
      : 'pending_review';

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'No valid rows supplied for import.' },
        { status: 400 }
      );
    }

    // Check existing question prefixes for duplicate detection (#11)
    let existingSet = new Set();
    if (skipDuplicates) {
      const { data: existingRows } = await auth.db
        .from('questions')
        .select('question_en')
        .limit(5000);
      existingSet = new Set(
        (existingRows ?? []).map((r) =>
          String(r.question_en || '')
            .trim()
            .toLowerCase()
            .slice(0, 120)
        )
      );
    }

    const dedupedRows = [];
    let skippedDuplicates = 0;

    rows.forEach((raw) => {
      const normalizedKey = String(raw.question_en || '')
        .trim()
        .toLowerCase()
        .slice(0, 120);
      if (skipDuplicates && existingSet.has(normalizedKey)) {
        skippedDuplicates += 1;
        return;
      }
      existingSet.add(normalizedKey);

      const subj =
        raw.section_name && raw.section_name !== 'General'
          ? raw.section_name
          : defaultSubject || 'General';
      const top = raw.chapter_name || defaultTopic || null;

      dedupedRows.push({
        ...raw,
        section_name: subj,
        subject: subj,
        chapter_name: top,
        topic: top,
        status: targetStatus,
        created_by: auth.user.id,
      });
    });

    if (dedupedRows.length === 0) {
      return NextResponse.json({
        insertedCount: 0,
        skippedDuplicates,
        mappedExamCount: examIds.length,
        targetStatus,
      });
    }

    const insertedIds = [];
    const chunkSize = 100;
    for (let i = 0; i < dedupedRows.length; i += chunkSize) {
      const chunk = dedupedRows.slice(i, i + chunkSize);
      const { data, error } = await insertChunkWithColumnFallback(auth.db, chunk);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      (data ?? []).forEach((row) => {
        if (row?.id) insertedIds.push(row.id);
      });
    }

    if (examIds.length > 0 && insertedIds.length > 0) {
      await bulkAddQuestionExamMappings(auth.db, insertedIds, examIds);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'bulk_import_questions',
      entityType: 'question',
      summary: `Imported ${insertedIds.length} questions (${skippedDuplicates} duplicates skipped) mapped to ${examIds.length} exam(s) as "${targetStatus}"`,
    });

    revalidateTag('mock-tests', { expire: 0 });
    revalidateTag('catalog', { expire: 0 });
    revalidatePath('/admin/questions');
    revalidatePath('/practice');

    return NextResponse.json(
      {
        insertedCount: insertedIds.length,
        skippedDuplicates,
        mappedExamCount: examIds.length,
        targetStatus,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Bulk import failed.' },
      { status: 500 }
    );
  }
}
