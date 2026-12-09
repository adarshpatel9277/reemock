import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const { data, error } = await auth.db
      .from('pyq_materials')
      .insert(body.payload)
      .select(
        'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, created_at, exams(name)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/pyq');
    return NextResponse.json({ material: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create study material.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    if (!body?.id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    const { data, error } = await auth.db
      .from('pyq_materials')
      .update(body.payload)
      .eq('id', body.id)
      .select(
        'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, created_at, exams(name)'
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/pyq');
    return NextResponse.json({ material: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update study material.' },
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

    const { error } = await auth.db.from('pyq_materials').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/pyq');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete study material.' },
      { status: 500 }
    );
  }
}
