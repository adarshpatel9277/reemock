import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export async function PATCH(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const patch = {};

    if (typeof body.full_name === 'string') {
      const trimmed = body.full_name.trim();
      if (!trimmed) {
        return NextResponse.json(
          { error: 'Full Name cannot be empty.' },
          { status: 400 }
        );
      }
      patch.full_name = trimmed;
    }

    if ('target_exam' in body) {
      patch.target_exam = body.target_exam
        ? String(body.target_exam).trim()
        : null;
    }

    if ('phone' in body) {
      patch.phone = body.phone ? String(body.phone).trim() : null;
    }

    if (body.preferred_lang === 'en' || body.preferred_lang === 'hi') {
      patch.preferred_lang = body.preferred_lang;
    }

    if ('avatar_url' in body) {
      patch.avatar_url = body.avatar_url ? String(body.avatar_url) : null;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ ok: true });
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const { data: existing } = await db
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    const { data, error } = existing
      ? await db
          .from('profiles')
          .update(patch)
          .eq('id', user.id)
          .select('*')
          .single()
      : await db
          .from('profiles')
          .insert({ id: user.id, ...patch })
          .select('*')
          .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ profile: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
