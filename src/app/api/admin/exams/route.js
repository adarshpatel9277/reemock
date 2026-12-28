import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';
import { logAdminAction } from '@/lib/auditLog';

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
      await logAdminAction(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: 'category_created',
        entityType: 'exam_category',
        entityId: data.id,
        summary: `Created exam category "${name}"`,
      });
      revalidateTag('catalog', { expire: 0 });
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

    const insertPayload = {
      category_id: payload.category_id,
      name,
      slug: toSlug(payload.slug || name),
      description: payload.description
        ? String(payload.description).trim()
        : null,
      is_active: payload.is_active !== false,
      official_source_url: payload.official_source_url
        ? String(payload.official_source_url).trim()
        : null,
      stages_json: Array.isArray(payload.stages_json) ? payload.stages_json : [],
      syllabus_json: Array.isArray(payload.syllabus_json)
        ? payload.syllabus_json
        : [],
      pattern_json:
        payload.pattern_json && typeof payload.pattern_json === 'object'
          ? payload.pattern_json
          : {},
    };

    const { data, error } = await runWithColumnFallback(
      insertPayload,
      (safePayload) =>
        auth.db.from('exams').insert(safePayload).select('*').single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'exam_created',
      entityType: 'exam',
      entityId: data.id,
      summary: `Created exam "${name}"`,
    });
    revalidateTag('catalog', { expire: 0 });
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
      revalidateTag('catalog', { expire: 0 });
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
    if (payload.official_source_url !== undefined) {
      updates.official_source_url = payload.official_source_url
        ? String(payload.official_source_url).trim()
        : null;
    }
    if (payload.stages_json !== undefined) {
      updates.stages_json = Array.isArray(payload.stages_json)
        ? payload.stages_json
        : [];
    }
    if (payload.syllabus_json !== undefined) {
      updates.syllabus_json = Array.isArray(payload.syllabus_json)
        ? payload.syllabus_json
        : [];
    }
    if (payload.pattern_json !== undefined) {
      updates.pattern_json =
        payload.pattern_json && typeof payload.pattern_json === 'object'
          ? payload.pattern_json
          : {};
    }

    const { data, error } = await runWithColumnFallback(updates, (safePayload) =>
      auth.db
        .from('exams')
        .update(safePayload)
        .eq('id', id)
        .select('*')
        .single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'exam_updated',
      entityType: 'exam',
      entityId: data.id,
      summary: `Updated exam "${data.name}"`,
    });
    revalidateTag('catalog', { expire: 0 });
    revalidatePath('/', 'layout');
    revalidatePath(`/exams/${data.slug}`);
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
    revalidateTag('catalog', { expire: 0 });
    revalidatePath('/', 'layout');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete exam record.' },
      { status: 500 }
    );
  }
}
