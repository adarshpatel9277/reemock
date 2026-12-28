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

function revalidateCatalog(extraSlug = '') {
  revalidateTag('catalog', { expire: 0 });
  revalidateTag('mock-tests', { expire: 0 });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/exams');
  revalidatePath('/admin/questions/import');
  if (extraSlug) revalidatePath(`/exams/${extraSlug}`);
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
      const slug = toSlug(payload.slug || name);
      if (!name || !slug) {
        return NextResponse.json(
          { error: 'Valid category name and URL slug are required.' },
          { status: 400 }
        );
      }

      const { data: dupRows } = await auth.db
        .from('exam_categories')
        .select('id, name, slug')
        .or(`slug.eq.${slug},name.ilike.${name.replace(/[(),]/g, '')}`)
        .limit(1);
      if (dupRows?.length > 0) {
        return NextResponse.json(
          { error: `Category "${dupRows[0].name}" or slug "${slug}" already exists.` },
          { status: 409 }
        );
      }

      const { data, error } = await auth.db
        .from('exam_categories')
        .insert({
          name,
          slug,
          display_order: Math.max(1, Number(payload.display_order) || 1),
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
      revalidateCatalog();
      return NextResponse.json({ category: data }, { status: 201 });
    }

    if (kind === 'subject') {
      const name = String(payload.name || '').trim();
      const slug = toSlug(payload.slug || name);
      const examId = String(payload.exam_id || '').trim();
      if (!examId) {
        return NextResponse.json(
          { error: 'Select a valid parent Exam before creating a Subject.' },
          { status: 400 }
        );
      }
      if (!name || !slug) {
        return NextResponse.json(
          { error: 'Valid subject name and URL slug are required.' },
          { status: 400 }
        );
      }

      const { data: parentExam } = await auth.db
        .from('exams')
        .select('id, name')
        .eq('id', examId)
        .maybeSingle();
      if (!parentExam) {
        return NextResponse.json(
          { error: 'Parent exam does not exist. Create or select an Exam first.' },
          { status: 400 }
        );
      }

      const { data: dupRows } = await auth.db
        .from('exam_subjects')
        .select('id, name, slug')
        .eq('exam_id', examId)
        .or(`slug.eq.${slug},name.ilike.${name.replace(/[(),]/g, '')}`)
        .limit(1);
      if (dupRows?.length > 0) {
        return NextResponse.json(
          { error: `Subject "${dupRows[0].name}" already exists under ${parentExam.name}.` },
          { status: 409 }
        );
      }

      const { data, error } = await auth.db
        .from('exam_subjects')
        .insert({
          exam_id: examId,
          name,
          slug,
          question_count: Math.max(0, Number(payload.question_count) || 25),
          max_marks: Math.max(0, Number(payload.max_marks) || 50),
          sort_order: Math.max(1, Number(payload.sort_order) || 1),
        })
        .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      await logAdminAction(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: 'subject_created',
        entityType: 'exam_subject',
        entityId: data.id,
        summary: `Created subject "${name}" under exam "${parentExam.name}"`,
      });
      revalidateCatalog();
      return NextResponse.json({ subject: data }, { status: 201 });
    }

    const name = String(payload.name || '').trim();
    const slug = toSlug(payload.slug || name);
    const categoryId = String(payload.category_id || '').trim();
    if (!categoryId) {
      return NextResponse.json(
        { error: 'Select a valid existing Category before creating an Exam.' },
        { status: 400 }
      );
    }
    if (!name || !slug) {
      return NextResponse.json(
        { error: 'Valid exam name and URL slug are required.' },
        { status: 400 }
      );
    }

    const { data: parentCat } = await auth.db
      .from('exam_categories')
      .select('id, name')
      .eq('id', categoryId)
      .maybeSingle();
    if (!parentCat) {
      return NextResponse.json(
        { error: 'Selected Category does not exist.' },
        { status: 400 }
      );
    }

    const { data: dupExam } = await auth.db
      .from('exams')
      .select('id, name, slug')
      .or(`slug.eq.${slug},and(category_id.eq.${categoryId},name.ilike.${name.replace(/[(),]/g, '')})`)
      .limit(1);
    if (dupExam?.length > 0) {
      return NextResponse.json(
        { error: `Exam "${dupExam[0].name}" or slug "${slug}" already exists.` },
        { status: 409 }
      );
    }

    const insertPayload = {
      category_id: categoryId,
      name,
      slug,
      description: payload.description ? String(payload.description).trim() : null,
      is_active: payload.is_active !== false,
      official_source_url: payload.official_source_url
        ? String(payload.official_source_url).trim()
        : null,
      stages_json: Array.isArray(payload.stages_json) ? payload.stages_json : [],
      syllabus_json: Array.isArray(payload.syllabus_json) ? payload.syllabus_json : [],
      pattern_json:
        payload.pattern_json && typeof payload.pattern_json === 'object'
          ? payload.pattern_json
          : {},
    };

    const { data, error } = await runWithColumnFallback(
      insertPayload,
      (safePayload) =>
        auth.db
          .from('exams')
          .insert(safePayload)
          .select(
            'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json'
          )
          .single()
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
      summary: `Created exam "${name}" under "${parentCat.name}"`,
    });
    revalidateCatalog(data.slug);
    return NextResponse.json({ exam: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create hierarchy record.' },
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
      const name = String(payload.name || '').trim();
      const slug = toSlug(payload.slug || name);
      if (!name || !slug) {
        return NextResponse.json(
          { error: 'Valid category name and slug are required.' },
          { status: 400 }
        );
      }

      const { data: dupRows } = await auth.db
        .from('exam_categories')
        .select('id, name')
        .neq('id', id)
        .or(`slug.eq.${slug},name.ilike.${name.replace(/[(),]/g, '')}`)
        .limit(1);
      if (dupRows?.length > 0) {
        return NextResponse.json(
          { error: `Another category already uses "${name}" or slug "${slug}".` },
          { status: 409 }
        );
      }

      const { data, error } = await auth.db
        .from('exam_categories')
        .update({
          name,
          slug,
          display_order: Math.max(1, Number(payload.display_order) || 1),
        })
        .eq('id', id)
        .select('id, name, slug, display_order')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateCatalog();
      return NextResponse.json({ category: data });
    }

    if (kind === 'subject') {
      const name = String(payload.name || '').trim();
      const slug = toSlug(payload.slug || name);
      const examId = String(payload.exam_id || '').trim();
      if (!name || !slug || !examId) {
        return NextResponse.json(
          { error: 'Parent exam, subject name, and slug are required.' },
          { status: 400 }
        );
      }

      const { data: dupRows } = await auth.db
        .from('exam_subjects')
        .select('id, name')
        .eq('exam_id', examId)
        .neq('id', id)
        .or(`slug.eq.${slug},name.ilike.${name.replace(/[(),]/g, '')}`)
        .limit(1);
      if (dupRows?.length > 0) {
        return NextResponse.json(
          { error: `Another subject in this exam already uses "${name}" or slug "${slug}".` },
          { status: 409 }
        );
      }

      const { data, error } = await auth.db
        .from('exam_subjects')
        .update({
          exam_id: examId,
          name,
          slug,
          question_count: Math.max(0, Number(payload.question_count) || 25),
          max_marks: Math.max(0, Number(payload.max_marks) || 50),
          sort_order: Math.max(1, Number(payload.sort_order) || 1),
        })
        .eq('id', id)
        .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateCatalog();
      return NextResponse.json({ subject: data });
    }

    const updates = {};
    if (payload.category_id !== undefined) {
      const catId = String(payload.category_id || '').trim();
      if (!catId) {
        return NextResponse.json(
          { error: 'Parent Category cannot be blank.' },
          { status: 400 }
        );
      }
      const { data: parentCat } = await auth.db
        .from('exam_categories')
        .select('id')
        .eq('id', catId)
        .maybeSingle();
      if (!parentCat) {
        return NextResponse.json(
          { error: 'Selected Category does not exist.' },
          { status: 400 }
        );
      }
      updates.category_id = catId;
    }
    if (payload.name !== undefined) {
      const name = String(payload.name).trim();
      if (!name) {
        return NextResponse.json({ error: 'Exam name cannot be blank.' }, { status: 400 });
      }
      updates.name = name;
    }
    if (payload.slug !== undefined) {
      const slug = toSlug(payload.slug || payload.name);
      if (!slug) {
        return NextResponse.json({ error: 'URL slug cannot be blank.' }, { status: 400 });
      }
      const { data: dupSlug } = await auth.db
        .from('exams')
        .select('id, name')
        .neq('id', id)
        .eq('slug', slug)
        .limit(1);
      if (dupSlug?.length > 0) {
        return NextResponse.json(
          { error: `Slug "${slug}" is already used by "${dupSlug[0].name}".` },
          { status: 409 }
        );
      }
      updates.slug = slug;
    }
    if (payload.description !== undefined) {
      updates.description = payload.description ? String(payload.description).trim() : null;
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
      updates.stages_json = Array.isArray(payload.stages_json) ? payload.stages_json : [];
    }
    if (payload.syllabus_json !== undefined) {
      updates.syllabus_json = Array.isArray(payload.syllabus_json) ? payload.syllabus_json : [];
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
        .select(
          'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json'
        )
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
    revalidateCatalog(data.slug);
    return NextResponse.json({ exam: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update hierarchy record.' },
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

    if (kind === 'category') {
      const { count } = await auth.db
        .from('exams')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', id);
      if ((count ?? 0) > 0) {
        return NextResponse.json(
          { error: `Cannot delete: ${count} exam(s) still belong to this category. Delete or move them first.` },
          { status: 409 }
        );
      }
      const { error } = await auth.db.from('exam_categories').delete().eq('id', id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateCatalog();
      return NextResponse.json({ deleted: true });
    }

    if (kind === 'subject') {
      const { error } = await auth.db.from('exam_subjects').delete().eq('id', id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateCatalog();
      return NextResponse.json({ deleted: true });
    }

    const { count: subjCount } = await auth.db
      .from('exam_subjects')
      .select('id', { count: 'exact', head: true })
      .eq('exam_id', id);
    if ((subjCount ?? 0) > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${subjCount} subject(s) still belong to this exam. Delete those subjects first.` },
        { status: 409 }
      );
    }

    const { error } = await auth.db.from('exams').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateCatalog();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete hierarchy record.' },
      { status: 500 }
    );
  }
}
