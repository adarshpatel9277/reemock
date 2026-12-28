import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';

async function requireAdminDb() {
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
    const auth = await requireAdminDb();
    if (auth.error) return auth.error;

    const body = await request.json();
    const studentName = String(body?.student_name || '').trim();
    const examCleared = String(body?.exam_cleared || '').trim();
    const rankOrScore = String(body?.rank_or_score || '').trim();
    const message = String(body?.message || '').trim();
    const isFeatured = body?.is_featured !== false;

    if (!studentName || !examCleared || !message) {
      return NextResponse.json(
        { error: 'Student name, exam cleared, and message are required.' },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from('testimonials')
      .insert({
        student_name: studentName,
        exam_cleared: examCleared,
        rank_or_score: rankOrScore || 'Topper',
        message,
        is_featured: isFeatured,
      })
      .select('id, student_name, exam_cleared, rank_or_score, message, is_featured, created_at')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateTag('testimonials', { expire: 0 });
    revalidatePath('/');
    return NextResponse.json({ testimonial: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to save testimonial' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminDb();
    if (auth.error) return auth.error;

    const body = await request.json();
    const id = body?.id;
    const isFeatured = body?.is_featured;

    if (!id || typeof isFeatured !== 'boolean') {
      return NextResponse.json(
        { error: 'id and boolean is_featured are required.' },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from('testimonials')
      .update({ is_featured: isFeatured })
      .eq('id', id)
      .select('id, student_name, exam_cleared, rank_or_score, message, is_featured, created_at')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateTag('testimonials', { expire: 0 });
    revalidatePath('/');
    return NextResponse.json({ testimonial: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update testimonial' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminDb();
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
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { error } = await auth.db.from('testimonials').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateTag('testimonials', { expire: 0 });
    revalidatePath('/');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete testimonial' },
      { status: 500 }
    );
  }
}
