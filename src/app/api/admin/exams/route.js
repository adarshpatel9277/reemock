import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function readDeleteParams(request) {
  const { searchParams } = new URL(request.url);
  let kind = searchParams.get('kind');
  let id = searchParams.get('id');
  if (!id) {
    try {
      const body = await request.json();
      kind = body?.kind || kind;
      id = body?.id || id;
    } catch {
      // Ignore empty body
    }
  }
  return { kind: kind || 'exam', id };
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'exam';
    const payload = body?.payload || {};

    if (kind === 'category') {
      const name = String(payload.name || '').trim();
      if (!name) {
        return NextResponse.json(
          { error: 'Category name is required.' },
          { status: 400 }
        );
      }

      const { data, error } = await auth.db
        .from('exam_categories')
        .insert({
          name,
          slug: toSlug(payload.slug || name),
          display_order: Number(payload.display_order) || 1,
        })
        .select('id, name, slug, display_order')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidatePath('/', 'layout');
      return NextResponse.json({ category: data }, { status: 201 });
    }

    const name = String(payload.name || '').trim();
    if (!name || !payload.category_id) {
      return NextResponse.json(
        { error: 'Exam name and category are required.' },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from('exams')
      .insert({
        category_id: payload.category_id,
        name,
        slug: toSlug(payload.slug || name),
        description: payload.description
          ? String(payload.description).trim()
          : null,
        is_active: payload.is_active !== false,
      })
      .select('id, category_id, name, slug, description, is_active')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ exam: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create exam record.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();
    const kind = body?.kind || 'exam';
    const id = body?.id;
    const payload = body?.payload || {};

    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    if (kind === 'category') {
      const updates = {
        name: String(payload.name || '').trim(),
        slug: toSlug(payload.slug || payload.name),
        display_order: Number(payload.display_order) || 1,
      };
      const { data, error } = await auth.db
        .from('exam_categories')
        .update(updates)
        .eq('id', id)
        .select('id, name, slug, display_order')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidatePath('/', 'layout');
      return NextResponse.json({ category: data });
    }

    const updates = {};
    if (payload.category_id !== undefined) updates.category_id = payload.category_id;
    if (payload.name !== undefined) updates.name = String(payload.name).trim();
    if (payload.slug !== undefined) {
      updates.slug = toSlug(payload.slug || payload.name);
    }
    if (payload.description !== undefined) {
      updates.description = payload.description
        ? String(payload.description).trim()
        : null;
    }
    if (payload.is_active !== undefined) {
      updates.is_active = Boolean(payload.is_active);
    }

    const { data, error } = await auth.db
      .from('exams')
      .update(updates)
      .eq('id', id)
      .select('id, category_id, name, slug, description, is_active')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ exam: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update exam record.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const { kind, id } = await readDeleteParams(request);
    if (!id) {
      return NextResponse.json({ error: 'id is required.' }, { status: 400 });
    }

    const table = kind === 'category' ? 'exam_categories' : 'exams';
    const { error } = await auth.db.from(table).delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete exam record.' },
      { status: 500 }
    );
  }
}
