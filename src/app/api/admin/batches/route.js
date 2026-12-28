import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';

function revalidateBatchRoutes() {
  revalidateTag('pass-plans', { expire: 0 });
  revalidatePath('/batches');
  revalidatePath('/');
  revalidatePath('/admin/batches');
  revalidatePath('/admin/coupons');
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();

    if (body?.kind === 'coupon') {
      const { data, error } = await runWithColumnFallback(
        body.payload,
        (payload) =>
          auth.db.from('coupons').insert(payload).select('*').single()
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateBatchRoutes();
      return NextResponse.json({ coupon: data }, { status: 201 });
    }

    const { data, error } = await runWithColumnFallback(
      body.payload,
      (payload) =>
        auth.db.from('batches').insert(payload).select('*, exams(name)').single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateBatchRoutes();
    return NextResponse.json({ batch: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create record' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    if (body?.kind === 'coupon') {
      const { data, error } = await runWithColumnFallback(
        body.payload,
        (payload) =>
          auth.db
            .from('coupons')
            .update(payload)
            .eq('id', id)
            .select('*')
            .single()
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidateBatchRoutes();
      return NextResponse.json({ coupon: data });
    }

    const { data, error } = await runWithColumnFallback(
      body.payload,
      (payload) =>
        auth.db
          .from('batches')
          .update(payload)
          .eq('id', id)
          .select('*, exams(name)')
          .single()
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateBatchRoutes();
    return NextResponse.json({ batch: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update record' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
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
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const table = kind === 'coupon' ? 'coupons' : 'batches';
    const { error } = await auth.db.from(table).delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateBatchRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete record' },
      { status: 500 }
    );
  }
}
