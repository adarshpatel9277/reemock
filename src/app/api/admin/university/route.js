import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { extractMissingColumnName, runWithColumnFallback } from '@/lib/dbSafe';
import { TOTAL_MOCK_SLOTS, formatSlotCode } from '@/lib/catalogData';

function revalidateUniversityViews() {
  revalidateTag('mock-tests', { expire: 0 });
  revalidateTag('catalog', { expire: 0 });
  revalidatePath('/');
  revalidatePath('/university');
  revalidatePath('/admin/university');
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

async function findOrCreateUniversitySlot(db, { universitySubjectId, slotNumber, slotMeta = {} }) {
  const safeSlot = Math.min(TOTAL_MOCK_SLOTS, Math.max(1, Number(slotNumber) || 1));
  const { data: existingList, error: findErr } = await db
    .from('mock_tests')
    .select('*')
    .eq('university_subject_id', universitySubjectId)
    .eq('slot_number', safeSlot)
    .limit(1);

  if (findErr) throw new Error(findErr.message);
  if (existingList?.[0]) return { test: existingList[0], created: false };

  const defaultTitle =
    String(slotMeta.title || '').trim() ||
    `University Mock ${formatSlotCode(safeSlot)}`;

  const insertPayload = {
    exam_id: null,
    university_subject_id: universitySubjectId,
    slot_number: safeSlot,
    title: defaultTitle,
    test_type: 'sectional',
    subject_name: slotMeta.subject_name ? String(slotMeta.subject_name).trim() : null,
    duration_minutes: Math.max(1, Number(slotMeta.duration_minutes) || 90),
    positive_marks: Number(slotMeta.positive_marks) || 1,
    negative_marks: Math.max(0, Number(slotMeta.negative_marks ?? 0)),
    is_free: slotMeta.is_free !== false,
    is_published: slotMeta.is_published !== false,
    status: 'published',
  };

  const { data: createdTest, error: insErr } = await runWithColumnFallback(
    insertPayload,
    (safe) => db.from('mock_tests').insert(safe).select('*').single()
  );

  if (insErr || !createdTest) {
    throw new Error(insErr?.message || 'Failed to create university mock slot.');
  }
  return { test: createdTest, created: true };
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'slot_questions';
    const universitySubjectId = searchParams.get('universitySubjectId');

    if (!universitySubjectId) {
      return NextResponse.json(
        { error: 'universitySubjectId is required.' },
        { status: 400 }
      );
    }

    if (mode === 'theory') {
      const { data, error } = await auth.db
        .from('university_theory_questions')
        .select('*')
        .eq('university_subject_id', universitySubjectId)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ theoryQuestions: data ?? [] });
    }

    const slotNumber = Number(searchParams.get('slotNumber') || 1);
    const { data: testRows } = await auth.db
      .from('mock_tests')
      .select('*')
      .eq('university_subject_id', universitySubjectId)
      .eq('slot_number', slotNumber)
      .limit(1);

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
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load university studio data.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'slot_question';

    if (kind === 'theory_question') {
      const p = body?.payload || {};
      if (!p.university_subject_id || !String(p.question_en || '').trim()) {
        return NextResponse.json(
          { error: 'university_subject_id and question_en are required.' },
          { status: 400 }
        );
      }

      const row = {
        university_subject_id: p.university_subject_id,
        unit_name: String(p.unit_name || 'Unit 1').trim() || 'Unit 1',
        question_type: p.question_type === 'short' ? 'short' : 'long',
        question_en: String(p.question_en).trim(),
        question_hi: p.question_hi ? String(p.question_hi).trim() : null,
        model_answer_en: p.model_answer_en ? String(p.model_answer_en).trim() : null,
        model_answer_hi: p.model_answer_hi ? String(p.model_answer_hi).trim() : null,
        is_expected: p.is_expected !== false,
        sort_order: Number(p.sort_order) || 1,
      };

      const { data, error } = await auth.db
        .from('university_theory_questions')
        .insert(row)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateUniversityViews();
      return NextResponse.json({ theoryQuestion: data }, { status: 201 });
    }

    const { universitySubjectId, slotNumber, slotMeta = {} } = body;
    if (!universitySubjectId || !slotNumber) {
      return NextResponse.json(
        { error: 'universitySubjectId and slotNumber are required.' },
        { status: 400 }
      );
    }

    const { test } = await findOrCreateUniversitySlot(auth.db, {
      universitySubjectId,
      slotNumber,
      slotMeta,
    });

    if (kind === 'slot_question_bulk') {
      const rows = Array.isArray(body?.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'No question rows supplied.' },
          { status: 400 }
        );
      }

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
        const { error: insErr } = await insertQuestionChunkSafe(auth.db, chunk);
        if (insErr) {
          return NextResponse.json({ error: insErr.message }, { status: 500 });
        }
      }

      revalidateUniversityViews();
      return NextResponse.json(
        { test, insertedCount: prepared.length },
        { status: 201 }
      );
    }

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
        { error: qErr?.message || 'Failed to add MCQ question.' },
        { status: 500 }
      );
    }

    revalidateUniversityViews();
    return NextResponse.json({ test, question: qData }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save university record.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'theory_question';
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    if (kind === 'theory_question') {
      const p = body?.payload || {};
      const updates = {
        unit_name: String(p.unit_name || 'Unit 1').trim() || 'Unit 1',
        question_type: p.question_type === 'short' ? 'short' : 'long',
        question_en: String(p.question_en || '').trim(),
        question_hi: p.question_hi ? String(p.question_hi).trim() : null,
        model_answer_en: p.model_answer_en ? String(p.model_answer_en).trim() : null,
        model_answer_hi: p.model_answer_hi ? String(p.model_answer_hi).trim() : null,
        is_expected: p.is_expected !== false,
        sort_order: Number(p.sort_order) || 1,
      };
      const { data, error } = await auth.db
        .from('university_theory_questions')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateUniversityViews();
      return NextResponse.json({ theoryQuestion: data });
    }

    if (kind === 'slot_meta') {
      const { data, error } = await runWithColumnFallback(body.payload, (safe) =>
        auth.db.from('mock_tests').update(safe).eq('id', id).select('*').single()
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateUniversityViews();
      return NextResponse.json({ test: data });
    }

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
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateUniversityViews();
    return NextResponse.json({ question: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update university record.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind') || 'theory_question';
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    const table =
      kind === 'slot_question' ? 'questions' : 'university_theory_questions';
    const { error } = await auth.db.from(table).delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateUniversityViews();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete record.' },
      { status: 500 }
    );
  }
}
