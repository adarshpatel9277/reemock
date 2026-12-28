import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { logAdminAction } from '@/lib/auditLog';

function revalidatePyqRoutes() {
  revalidateTag('mock-tests', { expire: 0 });
  revalidatePath('/pyq');
  revalidatePath('/admin/pyqs');
  revalidatePath('/exams');
  revalidatePath('/university');
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const mockId = body?.id ? String(body.id).trim() : '';
    if (!mockId) {
      return NextResponse.json(
        { error: 'Please select an existing mock test to tag as a PYQ paper.' },
        { status: 400 }
      );
    }

    const updatePayload = {
      test_type: 'pyq_mock',
      year: body?.year ? Number(body.year) : new Date().getFullYear(),
      shift: body?.shift ? String(body.shift).trim() : null,
    };
    if (body?.title && String(body.title).trim()) {
      updatePayload.title = String(body.title).trim();
    }
    if (typeof body?.is_free === 'boolean') {
      updatePayload.is_free = body.is_free;
    }
    if (typeof body?.is_published === 'boolean') {
      updatePayload.is_published = body.is_published;
    }

    const { data, error } = await auth.db
      .from('mock_tests')
      .update(updatePayload)
      .eq('id', mockId)
      .select(
        'id, exam_id, university_subject_id, title, test_type, year, shift, duration_minutes, is_free, is_published, exams(name), mock_test_questions(count)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'tag_pyq_mock',
      entityType: 'mock_test',
      entityId: data?.id,
      summary: `Tagged PYQ CBT paper (${updatePayload.year}): "${data?.title}"`,
    });

    revalidatePyqRoutes();
    return NextResponse.json({ paper: data }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to tag PYQ paper.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const mockId = body?.id ? String(body.id).trim() : '';
    if (!mockId) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    const raw = body?.payload || {};
    const updatePayload = {};
    if (raw.title !== undefined) updatePayload.title = String(raw.title).trim();
    if (raw.year !== undefined) {
      updatePayload.year = raw.year ? Number(raw.year) : null;
    }
    if (raw.shift !== undefined) {
      updatePayload.shift = raw.shift ? String(raw.shift).trim() : null;
    }
    if (typeof raw.is_free === 'boolean') updatePayload.is_free = raw.is_free;
    if (typeof raw.is_published === 'boolean') {
      updatePayload.is_published = raw.is_published;
    }

    const { data, error } = await auth.db
      .from('mock_tests')
      .update(updatePayload)
      .eq('id', mockId)
      .select(
        'id, exam_id, university_subject_id, title, test_type, year, shift, duration_minutes, is_free, is_published, exams(name), mock_test_questions(count)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'update_pyq_mock',
      entityType: 'mock_test',
      entityId: mockId,
      summary: `Updated PYQ CBT paper: "${data?.title}"`,
    });

    revalidatePyqRoutes();
    return NextResponse.json({ paper: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update PYQ paper.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {
        id = null;
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    // Untags from PYQ library cleanly without deleting the mock test or its questions
    const { error } = await auth.db
      .from('mock_tests')
      .update({ test_type: 'mock', year: null })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'untag_pyq_mock',
      entityType: 'mock_test',
      entityId: id,
      summary: `Removed PYQ tag from mock test (${id})`,
    });

    revalidatePyqRoutes();
    return NextResponse.json({ untagged: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to untag PYQ paper.' },
      { status: 500 }
    );
  }
}
