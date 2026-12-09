import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';

function revalidateTestViews() {
  revalidatePath('/');
  revalidatePath('/mocks');
  revalidatePath('/live');
  revalidatePath('/daily-quiz');
  revalidatePath('/pyq');
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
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
  } catch {
    return NextResponse.json(
      { error: 'Failed to load questions.' },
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

    if (kind === 'question_bulk') {
      const rows = Array.isArray(body?.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'No question rows supplied.' },
          { status: 400 }
        );
      }

      const chunkSize = 100;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = await auth.db.from('questions').insert(chunk);
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
      }

      revalidateTestViews();
      return NextResponse.json({ insertedCount: rows.length }, { status: 201 });
    }

    if (kind === 'question') {
      const { data, error } = await auth.db
        .from('questions')
        .insert(body.payload)
        .select(
          'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
        )
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateTestViews();
      return NextResponse.json({ question: data }, { status: 201 });
    }

    const { data, error } = await auth.db
      .from('mock_tests')
      .insert(body.payload)
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, cutoff_marks, year, shift, is_free, is_published, is_live, live_starts_at, live_ends_at, is_daily_quiz, exams(name)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateTestViews();
    return NextResponse.json({ test: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create mock test or question.' },
      { status: 500 }
    );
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
      const { data, error } = await auth.db
        .from('questions')
        .update(body.payload)
        .eq('id', id)
        .select(
          'id, test_id, section_name, chapter_name, topic_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
        )
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateTestViews();
      return NextResponse.json({ question: data });
    }

    const { data, error } = await auth.db
      .from('mock_tests')
      .update(body.payload)
      .eq('id', id)
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, cutoff_marks, year, shift, is_free, is_published, is_live, live_starts_at, live_ends_at, is_daily_quiz, exams(name)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateTestViews();
    return NextResponse.json({ test: data });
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
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateTestViews();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete record.' },
      { status: 500 }
    );
  }
}
