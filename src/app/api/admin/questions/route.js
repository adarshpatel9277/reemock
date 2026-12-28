import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';
import {
  buildQuestionExamLookup,
  syncQuestionExamMappings,
} from '@/lib/questionSharing';
import { canPublishQuestions, canReviewQuestions } from '@/lib/rbac';
import { logAdminAction } from '@/lib/auditLog';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

function revalidateBankRoutes() {
  revalidateTag('mock-tests', { expire: 0 });
  revalidateTag('catalog', { expire: 0 });
  revalidatePath('/admin/questions');
  revalidatePath('/admin/mocks');
  revalidatePath('/practice');
  revalidatePath('/tests/topic-wise');
}

function normalizeQuestionPayload(body, actorId, actorRole, isCreate = true) {
  const requestedStatus = String(body?.status || '').toLowerCase();
  let safeStatus = requestedStatus || 'draft';

  // Enforce RBAC workflow limits on status transitions (#8)
  if (!canPublishQuestions(actorRole)) {
    if (safeStatus === 'published') {
      safeStatus = canReviewQuestions(actorRole) ? 'approved' : 'pending_review';
    }
    if (safeStatus === 'approved' && !canReviewQuestions(actorRole)) {
      safeStatus = 'pending_review';
    }
  }

  const subject = String(body?.subject || body?.section_name || 'General').trim();
  const topic = String(body?.topic || body?.chapter_name || '').trim() || null;
  const subtopic = String(body?.subtopic || body?.topic_name || '').trim() || null;

  const payload = {
    test_id: body?.test_id || null,
    section_name: subject,
    subject,
    chapter_name: topic,
    topic,
    topic_name: subtopic,
    subtopic,
    question_order: Number(body?.question_order) || 1,
    question_en: String(body?.question_en || '').trim(),
    question_hi: String(body?.question_hi || '').trim() || null,
    options_en: Array.isArray(body?.options_en)
      ? body.options_en.slice(0, 4).map((o) => String(o || '').trim())
      : ['', '', '', ''],
    options_hi: Array.isArray(body?.options_hi)
      ? body.options_hi.slice(0, 4).map((o) => String(o || '').trim())
      : ['', '', '', ''],
    correct_option: Math.min(3, Math.max(0, Number(body?.correct_option ?? 0))),
    explanation_en: String(body?.explanation_en || '').trim() || null,
    explanation_hi: String(body?.explanation_hi || '').trim() || null,
    image_url: String(body?.image_url || '').trim() || null,
    video_solution_url: String(body?.video_solution_url || '').trim() || null,
    difficulty: ['easy', 'moderate', 'hard'].includes(
      String(body?.difficulty || '').toLowerCase()
    )
      ? String(body.difficulty).toLowerCase()
      : 'moderate',
    status: safeStatus,
    reviewer_comment: String(body?.reviewer_comment || '').trim() || null,
    tags: Array.isArray(body?.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    passage_en: String(body?.passage_en || '').trim() || null,
    passage_hi: String(body?.passage_hi || '').trim() || null,
    shortcut_en: String(body?.shortcut_en || '').trim() || null,
    shortcut_hi: String(body?.shortcut_hi || '').trim() || null,
    formula: String(body?.formula || '').trim() || null,
    common_mistake_en: String(body?.common_mistake_en || '').trim() || null,
    common_mistake_hi: String(body?.common_mistake_hi || '').trim() || null,
    estimated_seconds:
      body?.estimated_seconds !== '' && body?.estimated_seconds !== null
        ? Math.max(5, Number(body.estimated_seconds) || 45)
        : null,
    is_pyq: Boolean(body?.is_pyq),
    pyq_year: body?.pyq_year ? Number(body.pyq_year) : null,
    pyq_stage: String(body?.pyq_stage || '').trim() || null,
    pyq_shift: String(body?.pyq_shift || '').trim() || null,
    pyq_authenticity:
      body?.pyq_authenticity === 'pattern_practice'
        ? 'pattern_practice'
        : 'verified_official',
  };

  if (isCreate && actorId) {
    payload.created_by = actorId;
  }

  return payload;
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'list';

    if (mode === 'check_duplicate') {
      const text = String(searchParams.get('q') || '').trim();
      const excludeId = searchParams.get('excludeId') || null;
      if (text.length < 10) {
        return NextResponse.json({ duplicates: [] });
      }
      const snippet = text.slice(0, 60);
      let query = auth.db
        .from('questions')
        .select('id, question_en, section_name')
        .ilike('question_en', `%${snippet}%`)
        .limit(5);
      if (excludeId) {
        query = query.neq('id', excludeId);
      }
      const { data } = await query;
      return NextResponse.json({ duplicates: data ?? [] });
    }

    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') || 25)));
    const qText = String(searchParams.get('q') || '').trim();
    const examId = searchParams.get('examId') || 'all';
    const subject = searchParams.get('subject') || 'all';
    const topic = searchParams.get('topic') || 'all';
    const difficulty = searchParams.get('difficulty') || 'all';
    const status = searchParams.get('status') || 'all';
    const archived = searchParams.get('archived') || 'exclude'; // exclude | only | all
    const validationOnly = searchParams.get('validation') === 'issues';

    const ADMIN_QUESTION_COLUMNS =
      'id, test_id, question_order, section_name, chapter_name, topic_name, subject, topic, subtopic, difficulty, status, reviewer_comment, tags, passage_en, passage_hi, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, shortcut_en, shortcut_hi, formula, common_mistake_en, common_mistake_hi, estimated_seconds, image_url, video_solution_url, is_pyq, pyq_year, pyq_stage, pyq_shift, pyq_authenticity, mock_tests(id, title, exam_id)';
    const ADMIN_QUESTION_FALLBACK_COLUMNS =
      'id, test_id, question_order, section_name, chapter_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url, mock_tests(id, title, exam_id)';

    const totalMappingsRes = await auth.db
      .from('question_exam_map')
      .select('id', { count: 'exact', head: true });
    const totalMappingsCount = totalMappingsRes.count ?? 0;

    let examQuestionIds = null;
    if (examId && examId !== 'all') {
      const [{ data: mappedRows }, { data: examTests }] = await Promise.all([
        auth.db
          .from('question_exam_map')
          .select('question_id')
          .eq('exam_id', examId)
          .limit(500),
        auth.db
          .from('mock_tests')
          .select('id')
          .eq('exam_id', examId)
          .limit(200),
      ]);
      const idSet = new Set(
        (mappedRows ?? []).map((r) => r.question_id).filter(Boolean)
      );
      const testIds = (examTests ?? []).map((t) => t.id).filter(Boolean);
      if (testIds.length > 0 && idSet.size < 500) {
        const { data: legacyQs } = await auth.db
          .from('questions')
          .select('id')
          .in('test_id', testIds)
          .limit(500);
        (legacyQs ?? []).forEach((r) => {
          if (r?.id) idSet.add(r.id);
        });
      }
      examQuestionIds = Array.from(idSet);
      if (examQuestionIds.length === 0) {
        return NextResponse.json({
          questions: [],
          totalCount: 0,
          page,
          pageSize,
          totalPages: 1,
          uniqueQuestions: 0,
          totalMappings: totalMappingsCount,
        });
      }
    }

    let query = auth.db
      .from('questions')
      .select(ADMIN_QUESTION_COLUMNS, { count: 'exact' });

    if (qText) {
      query = query.or(
        `question_en.ilike.%${qText}%,section_name.ilike.%${qText}%,chapter_name.ilike.%${qText}%`
      );
    }
    if (examQuestionIds) {
      query = query.in('id', examQuestionIds.slice(0, 500));
    }
    if (subject && subject !== 'all') {
      query = query.eq('section_name', subject);
    }
    if (topic && topic !== 'all') {
      query = query.eq('chapter_name', topic);
    }
    if (difficulty && difficulty !== 'all') {
      query = query.eq('difficulty', difficulty);
    }
    if (status && status !== 'all') {
      query = query.eq('status', status);
    } else if (archived === 'exclude') {
      query = query.neq('status', 'archived');
    } else if (archived === 'only') {
      query = query.eq('status', 'archived');
    }

    // Order newest / question_order
    query = query.order('question_order', { ascending: true });

    if (!validationOnly) {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);
    } else {
      query = query.limit(500);
    }

    let res = await query;
    // Graceful retry without optional `status` / `difficulty` filter if columns not migrated yet
    if (res.error) {
      let basicQuery = auth.db
        .from('questions')
        .select(ADMIN_QUESTION_FALLBACK_COLUMNS, { count: 'exact' });
      if (qText) {
        basicQuery = basicQuery.ilike('question_en', `%${qText}%`);
      }
      if (examQuestionIds) {
        basicQuery = basicQuery.in('id', examQuestionIds.slice(0, 500));
      }
      if (subject && subject !== 'all') {
        basicQuery = basicQuery.eq('section_name', subject);
      }
      if (topic && topic !== 'all') {
        basicQuery = basicQuery.eq('chapter_name', topic);
      }
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      res = await basicQuery.order('question_order', { ascending: true }).range(from, to);
    }

    if (res.error) {
      return NextResponse.json({ error: res.error.message }, { status: 500 });
    }

    const pageRows = res.data ?? [];
    const pageIds = pageRows.map((row) => row.id).filter(Boolean);
    const examIdsByQuestion = new Map();
    if (pageIds.length > 0) {
      const { data: mapRows } = await auth.db
        .from('question_exam_map')
        .select('question_id, exam_id')
        .in('question_id', pageIds);
      (mapRows ?? []).forEach((m) => {
        if (!m?.question_id || !m?.exam_id) return;
        if (!examIdsByQuestion.has(m.question_id)) {
          examIdsByQuestion.set(m.question_id, new Set());
        }
        examIdsByQuestion.get(m.question_id).add(m.exam_id);
      });
    }
    pageRows.forEach((row) => {
      const legacyExamId = row.mock_tests?.exam_id;
      if (legacyExamId) {
        if (!examIdsByQuestion.has(row.id)) {
          examIdsByQuestion.set(row.id, new Set());
        }
        examIdsByQuestion.get(row.id).add(legacyExamId);
      }
    });
    const lookup = { examIdsByQuestion, totalMappings: totalMappingsCount };

    let rows = pageRows.map((row) => ({
      ...row,
      mapped_exam_ids: Array.from(lookup.examIdsByQuestion.get(row.id) ?? []),
      subject: row.subject || row.section_name || 'General',
      topic: row.topic || row.chapter_name || '',
      subtopic: row.subtopic || row.topic_name || '',
      status: row.status || 'published',
      difficulty: row.difficulty || 'moderate',
    }));

    if (validationOnly) {
      rows = rows.filter(
        (r) =>
          !r.question_hi ||
          !r.explanation_en ||
          (r.mapped_exam_ids?.length ?? 0) === 0
      );
    }

    const totalCount = validationOnly ? rows.length : res.count ?? rows.length;
    const finalRows = validationOnly
      ? rows.slice((page - 1) * pageSize, page * pageSize)
      : rows;

    return NextResponse.json({
      questions: finalRows,
      totalCount,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
      uniqueQuestions: res.count ?? rows.length,
      totalMappings: lookup.totalMappings,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load questions.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const mappedExamIds = Array.isArray(body?.exam_ids) ? body.exam_ids : [];
    const payload = normalizeQuestionPayload(
      body,
      auth.user.id,
      auth.normalizedRole,
      true
    );

    if (!payload.question_en) {
      return NextResponse.json(
        { error: 'Question statement (English) is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await runWithColumnFallback(payload, (safePayload) =>
      auth.db.from('questions').insert(safePayload).select('*').single()
    );

    if (error || !data) {
      return safeErrorResponse('Failed to create question.', 500);
    }

    if (mappedExamIds.length > 0) {
      await syncQuestionExamMappings(auth.db, data.id, mappedExamIds);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'question_created',
      entityType: 'question',
      entityId: data.id,
      summary: `Created question (${payload.subject}) mapped to ${mappedExamIds.length} exam(s)`,
    });

    revalidateBankRoutes();
    return NextResponse.json(
      { question: { ...data, mapped_exam_ids: mappedExamIds } },
      { status: 201 }
    );
  } catch {
    return safeErrorResponse('Failed to create question.', 500);
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    if (body?.action === 'clone') {
      const { data: src } = await auth.db
        .from('questions')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!src) {
        return NextResponse.json({ error: 'Source question not found.' }, { status: 404 });
      }
      const { id: _oldId, created_at: _ca, ...rest } = src;
      const clonePayload = {
        ...rest,
        question_en: `${src.question_en} (Copy)`,
        status: 'draft',
        created_by: auth.user.id,
      };
      const { data: cloned, error: cloneErr } = await runWithColumnFallback(
        clonePayload,
        (safePayload) =>
          auth.db.from('questions').insert(safePayload).select('*').single()
      );
      if (cloneErr || !cloned) {
        return NextResponse.json(
          { error: cloneErr?.message || 'Could not clone question.' },
          { status: 500 }
        );
      }
      const lookup = await buildQuestionExamLookup(auth.db);
      const srcExams = Array.from(lookup.examIdsByQuestion.get(id) ?? []);
      if (srcExams.length > 0) {
        await syncQuestionExamMappings(auth.db, cloned.id, srcExams);
      }
      revalidateBankRoutes();
      return NextResponse.json(
        { question: { ...cloned, mapped_exam_ids: srcExams } },
        { status: 201 }
      );
    }

    const mappedExamIds = Array.isArray(body?.exam_ids) ? body.exam_ids : null;
    const payload = normalizeQuestionPayload(
      body,
      auth.user.id,
      auth.normalizedRole,
      false
    );

    const { data, error } = await runWithColumnFallback(payload, (safePayload) =>
      auth.db
        .from('questions')
        .update(safePayload)
        .eq('id', id)
        .select('*')
        .single()
    );

    if (error || !data) {
      return safeErrorResponse('Failed to update question.', 500);
    }

    if (mappedExamIds !== null) {
      await syncQuestionExamMappings(auth.db, id, mappedExamIds);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'question_updated',
      entityType: 'question',
      entityId: id,
      summary: `Updated question "${payload.question_en.slice(0, 60)}" (status: ${payload.status})`,
    });

    revalidateBankRoutes();
    return NextResponse.json({
      question: {
        ...data,
        mapped_exam_ids: mappedExamIds ?? [],
      },
    });
  } catch {
    return safeErrorResponse('Failed to update question.', 500);
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    // Soft-archive if used in past attempts (#10), otherwise archive cleanly
    const { count: usageCount } = await auth.db
      .from('attempt_answers')
      .select('id', { count: 'exact', head: true })
      .eq('question_id', id);

    if ((usageCount ?? 0) > 0) {
      const { error } = await runWithColumnFallback(
        { status: 'archived' },
        (safePayload) =>
          auth.db.from('questions').update(safePayload).eq('id', id)
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      await logAdminAction(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: 'question_archived',
        entityType: 'question',
        entityId: id,
        summary: `Soft-archived question ${id} (used in ${usageCount} attempt answers)`,
      });
      revalidateBankRoutes();
      return NextResponse.json({ archived: true });
    }

    const { error } = await auth.db.from('questions').delete().eq('id', id);
    if (error) {
      return safeErrorResponse('Failed to delete question.', 500);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'question_deleted',
      entityType: 'question',
      entityId: id,
      summary: `Deleted unused question ${id}`,
    });

    revalidateBankRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return safeErrorResponse('Failed to delete question.', 500);
  }
}
