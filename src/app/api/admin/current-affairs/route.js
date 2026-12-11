import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { logAdminAction } from '@/lib/auditLog';
import { runWithColumnFallback } from '@/lib/dbSafe';

function revalidateCaRoutes() {
  revalidatePath('/current-affairs');
  revalidatePath('/admin/current-affairs');
}

function buildCaPayload(source = {}) {
  const periodRaw = String(source.period_type || 'daily').toLowerCase();
  const periodType = ['daily', 'weekly', 'monthly'].includes(periodRaw)
    ? periodRaw
    : 'daily';
  const rawUrl = String(source.source_url || '').trim();
  const safeUrl =
    rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : null;

  return {
    title: String(source.title || source.headline || '').trim(),
    category: String(source.category || 'National').trim(),
    period_type: periodType,
    published_date:
      source.published_date || new Date().toISOString().slice(0, 10),
    event_date: source.event_date ? String(source.event_date).slice(0, 10) : null,
    source_url: safeUrl,
    summary: String(source.summary || '').trim(),
    linked_mock_id: source.linked_mock_id || null,
    is_published: source.is_published !== false,
  };
}

export async function GET() {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    let res = await auth.db
      .from('current_affairs')
      .select('*, mock_tests(id, title)')
      .order('published_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (res.error) {
      res = await auth.db
        .from('current_affairs')
        .select('*')
        .order('created_at', { ascending: false });
    }

    if (res.error) {
      return NextResponse.json({ error: res.error.message }, { status: 500 });
    }
    return NextResponse.json({ items: res.data ?? [] });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load current affairs.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const payload = buildCaPayload(body);

    if (!payload.title) {
      return NextResponse.json(
        { error: 'Headline / Title is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await runWithColumnFallback(payload, (safePayload) =>
      auth.db.from('current_affairs').insert(safePayload).select('*').single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'create_current_affair',
      entityType: 'current_affair',
      entityId: data?.id,
      summary: `Created ${payload.period_type} current affairs capsule: "${payload.title}"`,
    });

    revalidateCaRoutes();
    return NextResponse.json({ item: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create current affairs capsule.' },
      { status: 500 }
    );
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

    const payload = buildCaPayload(body?.payload || body);
    if (!payload.title) {
      return NextResponse.json(
        { error: 'Headline / Title is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await runWithColumnFallback(payload, (safePayload) =>
      auth.db
        .from('current_affairs')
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
      actorRole: auth.role,
      action: 'update_current_affair',
      entityType: 'current_affair',
      entityId: id,
      summary: `Updated current affairs capsule: "${payload.title}"`,
    });

    revalidateCaRoutes();
    return NextResponse.json({ item: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update current affairs capsule.' },
      { status: 500 }
    );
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

    const { error } = await auth.db
      .from('current_affairs')
      .delete()
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.role,
      action: 'delete_current_affair',
      entityType: 'current_affair',
      entityId: id,
      summary: `Deleted current affairs capsule (${id})`,
    });

    revalidateCaRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete current affairs capsule.' },
      { status: 500 }
    );
  }
}
