import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { extractMissingColumnName, runWithColumnFallback } from '@/lib/dbSafe';
import { bulkAddQuestionExamMappings } from '@/lib/questionSharing';
import { TOTAL_MOCK_SLOTS, formatSlotCode } from '@/lib/catalogData';
import { logSecurityEvent } from '@/lib/audit-log';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

function revalidateTestViews() {
  revalidateTag('mock-tests', { expire: 0 });
  revalidateTag('live-tests', { expire: 0 });
  revalidatePath('/');
  revalidatePath('/exams');
  revalidatePath('/mocks');
  revalidatePath('/live');
  revalidatePath('/daily-quiz');
  revalidatePath('/pyq');
  revalidatePath('/practice');
}

async function insertQuestionChunkSafe(db, rows) {
  let payloadRows = rows.map((r) => ({ ...r }));
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const res = await db.from('questions').insert(payloadRows).select('id');
    if (!res.error) return res;
    const badCol = extractMissingColumnName(res.error.message);
    if (badCol) {
      payloadRows = payloadRows.map((row) => {
        const copy = { ...row };
        delete copy[badCol];
        return copy;
      });
      continue;
    }
    return res;
  }
  return { data: null, error: { message: 'Failed bulk insert after schema retries.' } };
}

async function findOrCreateSlotTest(db, { examId, examSubjectId, slotNumber, slotMeta = {} }) {
  const safeSlot = Math.min(TOTAL_MOCK_SLOTS, Math.max(1, Number(slotNumber) || 1));
  let existingQuery = db
    .from('mock_tests')
    .select('*, exams(name)')
    .eq('exam_id', examId)
    .eq('slot_number', safeSlot)
    .is('university_subject_id', null);

  if (examSubjectId) {
    existingQuery = existingQuery.eq('exam_subject_id', examSubjectId);
  } else {
    existingQuery = existingQuery.is('exam_subject_id', null);
  }

  const { data: existingList, error: findErr } = await existingQuery.limit(1);
  if (findErr) throw new Error(findErr.message);
  if (existingList?.[0]) return { test: existingList[0], created: false };

  const defaultTitle =
    String(slotMeta.title || '').trim() ||
    `Mock ${formatSlotCode(safeSlot)}`;

  const insertPayload = {
    exam_id: examId,
    exam_subject_id: examSubjectId || null,
    slot_number: safeSlot,
    title: defaultTitle,
    test_type: examSubjectId ? 'sectional' : 'full_mock',
    subject_name: slotMeta.subject_name ? String(slotMeta.subject_name).trim() : null,
    duration_minutes: Math.max(1, Number(slotMeta.duration_minutes) || 60),
    positive_marks: Number(slotMeta.positive_marks) || 1,
    negative_marks: Math.max(0, Number(slotMeta.negative_marks ?? 0)),
    is_free: slotMeta.is_free !== false,
    is_published: slotMeta.is_published !== false,
    status: 'published',
  };

  const { data: createdTest, error: insErr } = await runWithColumnFallback(
    insertPayload,
    (safe) => db.from('mock_tests').insert(safe).select('*, exams(name)').single()
  );

  if (insErr || !createdTest) {
    throw new Error(insErr?.message || 'Failed to auto-create mock slot.');
  }
  return { test: createdTest, created: true };
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'questions';

    if (mode === 'slot_questions') {
      const examId = searchParams.get('examId');
      const examSubjectId = searchParams.get('examSubjectId') || null;
      const slotNumber = Number(searchParams.get('slotNumber'));
      if (!examId || !slotNumber) {
        return NextResponse.json(
          { error: 'examId and slotNumber are required.' },
          { status: 400 }
        );
      }

      let tQuery = auth.db
        .from('mock_tests')
        .select('*, exams(name)')
        .eq('exam_id', examId)
        .eq('slot_number', slotNumber)
        .is('university_subject_id', null);

      if (examSubjectId) tQuery = tQuery.eq('exam_subject_id', examSubjectId);
      else tQuery = tQuery.is('exam_subject_id', null);

      const { data: testRows } = await tQuery.limit(1);
      const test = testRows?.[0] || null;
      if (!test) {
        return NextResponse.json({ test: null, questions: [] });
      }

      const { data: questions, error: qErr } = await auth.db
        .from('questions')
        .select(
          'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
        )
        .eq('test_id', test.id)
        .order('question_order', { ascending: true });

      if (qErr) {
        return NextResponse.json({ error: qErr.message }, { status: 500 });
      }
      return NextResponse.json({ test, questions: questions ?? [] });
    }

    const testId = searchParams.get('testId');
    if (!testId) {
      return NextResponse.json(
        { error: 'testId is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from('questions')
      .select(
        'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
      )
      .eq('test_id', testId)
      .order('question_order', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ questions: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load questions.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'test';

    if (kind === 'slot_question' || kind === 'slot_question_bulk') {
      const { examId, examSubjectId = null, slotNumber, slotMeta = {} } = body;
      if (!examId || !slotNumber) {
        return NextResponse.json(
          { error: 'examId and slotNumber are required.' },
          { status: 400 }
        );
      }

      const { test } = await findOrCreateSlotTest(auth.db, {
        examId,
        examSubjectId: examSubjectId || null,
        slotNumber,
        slotMeta,
      });

      if (kind === 'slot_question') {
        const qPayload = {
          ...(body.payload || {}),
          test_id: test.id,
          subject: body?.payload?.section_name || 'General',
          status: 'published',
        };
        const { data: qData, error: qErr } = await runWithColumnFallback(
          qPayload,
          (safe) =>
            auth.db
              .from('questions')
              .insert(safe)
              .select(
                'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
              )
              .single()
        );
        if (qErr || !qData) {
          return NextResponse.json(
            { error: qErr?.message || 'Could not save question.' },
            { status: 500 }
          );
        }
        await bulkAddQuestionExamMappings(auth.db, [qData.id], [examId]);
        revalidateTestViews();
        return NextResponse.json({ test, question: qData }, { status: 201 });
      }

      const rows = Array.isArray(body?.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'No question rows supplied.' },
          { status: 400 }
        );
      }

      const insertedIds = [];
      const prepared = rows.map((row) => ({
        ...row,
        test_id: test.id,
        section_name:
          row.section_name && row.section_name !== 'General'
            ? row.section_name
            : slotMeta.subject_name || 'General',
        subject:
          row.section_name && row.section_name !== 'General'
            ? row.section_name
            : slotMeta.subject_name || 'General',
        status: 'published',
      }));

      for (let i = 0; i < prepared.length; i += 100) {
        const chunk = prepared.slice(i, i + 100);
        const { data: insRows, error: insErr } = await insertQuestionChunkSafe(
          auth.db,
          chunk
        );
        if (insErr) {
          return NextResponse.json({ error: insErr.message }, { status: 500 });
        }
        (insRows ?? []).forEach((r) => {
          if (r?.id) insertedIds.push(r.id);
        });
      }

      await bulkAddQuestionExamMappings(auth.db, insertedIds, [examId]);
      revalidateTestViews();
      return NextResponse.json(
        { test, insertedCount: insertedIds.length },
        { status: 201 }
      );
    }

    if (kind === 'question_bulk') {
      const rows = Array.isArray(body?.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'No question rows supplied.' },
          { status: 400 }
        );
      }

      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100);
        const { error } = await insertQuestionChunkSafe(auth.db, chunk);
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
      }

      revalidateTestViews();
      return NextResponse.json({ insertedCount: rows.length }, { status: 201 });
    }

    if (kind === 'question') {
      const { data, error } = await runWithColumnFallback(body.payload, (safe) =>
        auth.db
          .from('questions')
          .insert(safe)
          .select(
            'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
          )
          .single()
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateTestViews();
      return NextResponse.json({ question: data }, { status: 201 });
    }

    const { data, error } = await runWithColumnFallback(body.payload, (payload) =>
      auth.db.from('mock_tests').insert(payload).select('*, exams(name)').single()
    );

    if (error) {
      return safeErrorResponse('Failed to create mock test.', 500);
    }
    await logSecurityEvent(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'mock_created',
      targetType: 'mock_test',
      targetId: data?.id || null,
      outcome: 'success',
      summary: `Created mock test "${data?.title || ''}"`,
    });
    revalidateTestViews();
    return NextResponse.json(
      { test: data },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse('Failed to create mock test or question.', 500);
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'test';
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    if (kind === 'question') {
      const { data, error } = await runWithColumnFallback(body.payload, (safe) =>
        auth.db
          .from('questions')
          .update(safe)
          .eq('id', id)
          .select(
            'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
          )
          .single()
      );

      if (error) {
        return safeErrorResponse('Failed to update question.', 500);
      }
      await logSecurityEvent(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: 'question_updated',
        targetType: 'question',
        targetId: id,
        outcome: 'success',
        summary: `Updated question ${id} via mock editor`,
      });
      revalidateTestViews();
      return NextResponse.json(
        { question: data },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const { data, error } = await runWithColumnFallback(body.payload, (payload) =>
      auth.db
        .from('mock_tests')
        .update(payload)
        .eq('id', id)
        .select('*, exams(name)')
        .single()
    );

    if (error) {
      return safeErrorResponse('Failed to update mock test.', 500);
    }
    await logSecurityEvent(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: body?.payload?.is_published === true ? 'mock_published' : 'mock_updated',
      targetType: 'mock_test',
      targetId: id,
      outcome: 'success',
      summary: `Updated mock test "${data?.title || id}"`,
    });
    revalidateTestViews();
    return NextResponse.json(
      { test: data },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to update mock test or question.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    let kind = searchParams.get('kind');
    let id = searchParams.get('id');

    if (!id) {
      try {
        const body = await request.json();
        kind = body?.kind || kind;
        id = body?.id || id;
      } catch {
        id = null;
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    const table = kind === 'question' ? 'questions' : 'mock_tests';
    const { error } = await auth.db.from(table).delete().eq('id', id);

    if (error) {
      return safeErrorResponse('Failed to delete record.', 500);
    }
    await logSecurityEvent(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: kind === 'question' ? 'question_deleted' : 'mock_deleted',
      targetType: kind === 'question' ? 'question' : 'mock_test',
      targetId: id,
      outcome: 'success',
      summary: `Deleted ${kind === 'question' ? 'question' : 'mock test'} ${id}`,
    });
    revalidateTestViews();
    return NextResponse.json(
      { deleted: true },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete record.' },
      { status: 500 }
    );
  }
}
