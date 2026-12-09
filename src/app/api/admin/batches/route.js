import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';

async function requireStrictAdminDb() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const role = await getUserRole(supabase, user.id);
  if (role !== 'admin') {
    return {
      error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return { db: hasServiceRoleKey() ? createAdminClient() : supabase };
}

export async function POST(request) {
  try {
    const auth = await requireStrictAdminDb();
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
    const auth = await requireStrictAdminDb();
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
    return NextResponse.json({ batch: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update record' },
      { status: 500 }
    );
  }
}
