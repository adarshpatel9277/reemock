import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';

function revalidateCaRoutes() {
  revalidatePath('/current-affairs');
  revalidatePath('/admin/current-affairs');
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
    const payload = {
      headline: String(body?.headline || '').trim(),
      category: String(body?.category || 'National').trim(),
      published_date:
        body?.published_date || new Date().toISOString().slice(0, 10),
      summary: String(body?.summary || '').trim(),
      linked_mock_id: body?.linked_mock_id || null,
      is_published: body?.is_published !== false,
    };

    if (!payload.headline) {
      return NextResponse.json(
        { error: 'Headline is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await runWithColumnFallback(payload, (safePayload) =>
      auth.db.from('current_affairs').insert(safePayload).select('*').single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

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

    const payload = body?.payload || {
      headline: String(body?.headline || '').trim(),
      category: String(body?.category || 'National').trim(),
      published_date:
        body?.published_date || new Date().toISOString().slice(0, 10),
      summary: String(body?.summary || '').trim(),
      linked_mock_id: body?.linked_mock_id || null,
      is_published: body?.is_published !== false,
    };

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

    revalidateCaRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete current affairs capsule.' },
      { status: 500 }
    );
  }
}
