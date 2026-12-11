import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { logAdminAction } from '@/lib/auditLog';
import { runWithColumnFallback } from '@/lib/dbSafe';

function revalidatePyqRoutes() {
  revalidatePath('/pyq');
  revalidatePath('/admin/pyqs');
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const rawPayload = body?.payload || {};
    const { data, error } = await runWithColumnFallback(
      rawPayload,
      (safePayload) =>
        auth.db
          .from('pyq_materials')
          .insert(safePayload)
          .select('*, exams(name)')
          .single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'create_pyq_material',
      entityType: 'pyq_material',
      entityId: data?.id,
      summary: `Uploaded ${rawPayload.material_type || 'pyq'}: "${data?.title || rawPayload.title}"`,
    });

    revalidatePyqRoutes();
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

    const rawPayload = body?.payload || {};
    const { data, error } = await runWithColumnFallback(
      rawPayload,
      (safePayload) =>
        auth.db
          .from('pyq_materials')
          .update(safePayload)
          .eq('id', body.id)
          .select('*, exams(name)')
          .single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'update_pyq_material',
      entityType: 'pyq_material',
      entityId: body.id,
      summary: `Updated study material: "${data?.title || rawPayload.title}"`,
    });

    revalidatePyqRoutes();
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

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'delete_pyq_material',
      entityType: 'pyq_material',
      entityId: id,
      summary: `Deleted study material (${id})`,
    });

    revalidatePyqRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete study material.' },
      { status: 500 }
    );
  }
}
