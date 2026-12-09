import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();

    if (body?.kind === 'coupon') {
      const { data, error } = await auth.db
        .from('coupons')
        .insert(body.payload)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidatePath('/batches');
      return NextResponse.json({ coupon: data }, { status: 201 });
    }

    const { data, error } = await auth.db
      .from('batches')
      .insert(body.payload)
      .select('*, exams(name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/batches');
    revalidatePath('/');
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
      const { data, error } = await auth.db
        .from('coupons')
        .update(body.payload)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidatePath('/batches');
      return NextResponse.json({ coupon: data });
    }

    const { data, error } = await auth.db
      .from('batches')
      .update(body.payload)
      .eq('id', id)
      .select('*, exams(name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath('/batches');
    revalidatePath('/');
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

    revalidatePath('/batches');
    revalidatePath('/');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete record' },
      { status: 500 }
    );
  }
}
