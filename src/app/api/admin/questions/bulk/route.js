import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';
import {
  buildQuestionExamLookup,
  bulkAddQuestionExamMappings,
} from '@/lib/questionSharing';
import { canPublishQuestions, canReviewQuestions } from '@/lib/rbac';
import { logAdminAction } from '@/lib/auditLog';

/**
 * Bulk Actions Endpoint for 100k-Scale Question Bank (#1 & #17):
 * Supports explicit `questionIds` OR `selectAllMatching: true` with active filters!
 */
export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const action = String(body?.action || '');
    const selectAllMatching = Boolean(body?.selectAllMatching);
    const filters = body?.filters || {};

    let targetIds = Array.isArray(body?.questionIds) ? body.questionIds : [];

    if (selectAllMatching) {
      let query = auth.db.from('questions').select('id').limit(5000);

      const qText = String(filters?.q || '').trim();
      if (qText) {
        query = query.or(
          `question_en.ilike.%${qText}%,section_name.ilike.%${qText}%,chapter_name.ilike.%${qText}%`
        );
      }
      if (filters?.subject && filters.subject !== 'all') {
        query = query.eq('section_name', filters.subject);
      }
      if (filters?.topic && filters.topic !== 'all') {
        query = query.eq('chapter_name', filters.topic);
      }
      if (filters?.difficulty && filters.difficulty !== 'all') {
        query = query.eq('difficulty', filters.difficulty);
      }
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      } else if (filters?.archived === 'only') {
        query = query.eq('status', 'archived');
      } else if (filters?.archived !== 'all') {
        query = query.neq('status', 'archived');
      }

      if (filters?.examId && filters.examId !== 'all') {
        const lookup = await buildQuestionExamLookup(auth.db);
        const mappedIds = Array.from(
          lookup.questionIdsByExam.get(filters.examId) ?? []
        );
        if (mappedIds.length === 0) {
          return NextResponse.json({ affected: 0 });
        }
        query = query.in('id', mappedIds.slice(0, 1000));
      }

      const { data: matchRows, error: matchErr } = await query;
      if (matchErr) {
        return NextResponse.json({ error: matchErr.message }, { status: 500 });
      }
      targetIds = (matchRows ?? []).map((r) => r.id);
    }

    targetIds = Array.from(new Set(targetIds.filter(Boolean)));
    if (targetIds.length === 0) {
      return NextResponse.json(
        { error: 'No matching questions selected.' },
        { status: 400 }
      );
    }

    // RBAC checks per bulk action (#8)
    if (action === 'publish' && !canPublishQuestions(auth.normalizedRole)) {
      return NextResponse.json(
        { error: 'Only Owner or Admin can bulk-publish questions.' },
        { status: 403 }
      );
    }
    if (action === 'approve' && !canReviewQuestions(auth.normalizedRole)) {
      return NextResponse.json(
        { error: 'Reviewer, Admin, or Owner permission required to approve.' },
        { status: 403 }
      );
    }

    if (action === 'map_exams') {
      const examIds = Array.isArray(body?.examIds) ? body.examIds : [];
      if (examIds.length === 0) {
        return NextResponse.json(
          { error: 'Select at least one target exam to map.' },
          { status: 400 }
        );
      }
      const mapResult = await bulkAddQuestionExamMappings(
        auth.db,
        targetIds,
        examIds
      );
      if (mapResult.error) {
        return NextResponse.json(
          { error: mapResult.error.message },
          { status: 500 }
        );
      }
      await logAdminAction(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: 'bulk_map_exams',
        entityType: 'question_exam_map',
        summary: `Mapped ${targetIds.length} question(s) across ${examIds.length} exam(s)`,
      });
      revalidatePath('/admin/questions');
      return NextResponse.json({ affected: targetIds.length, action });
    }

    let updatePatch = null;
    if (action === 'publish') updatePatch = { status: 'published' };
    else if (action === 'approve') updatePatch = { status: 'approved' };
    else if (action === 'draft') updatePatch = { status: 'draft' };
    else if (action === 'archive') updatePatch = { status: 'archived' };
    else if (action === 'restore') updatePatch = { status: 'draft' };
    else if (action === 'assign_taxonomy') {
      updatePatch = {};
      if (body?.subject) {
        updatePatch.section_name = String(body.subject).trim();
        updatePatch.subject = String(body.subject).trim();
      }
      if (body?.topic) {
        updatePatch.chapter_name = String(body.topic).trim();
        updatePatch.topic = String(body.topic).trim();
      }
      if (Object.keys(updatePatch).length === 0) {
        return NextResponse.json(
          { error: 'Enter Subject or Topic to assign.' },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'Unsupported bulk action.' },
        { status: 400 }
      );
    }

    const chunkSize = 200;
    for (let i = 0; i < targetIds.length; i += chunkSize) {
      const chunk = targetIds.slice(i, i + chunkSize);
      const { error } = await runWithColumnFallback(updatePatch, (safePatch) =>
        auth.db.from('questions').update(safePatch).in('id', chunk)
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: `bulk_${action}`,
      entityType: 'question',
      summary: `Executed bulk "${action}" on ${targetIds.length} question(s)`,
    });

    revalidateTag('mock-tests', { expire: 0 });
    revalidateTag('catalog', { expire: 0 });
    revalidatePath('/admin/questions');
    revalidatePath('/practice');
    return NextResponse.json({ affected: targetIds.length, action });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Bulk action failed.' },
      { status: 500 }
    );
  }
}
