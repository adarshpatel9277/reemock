import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  isSafeHttpUrl,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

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
      const nextAvatar = body.avatar_url ? String(body.avatar_url).trim() : null;
      if (nextAvatar && !isSafeHttpUrl(nextAvatar)) {
        return safeErrorResponse('Invalid avatar URL.', 400);
      }
      patch.avatar_url = nextAvatar;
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
      return safeErrorResponse('Failed to update profile.', 500);
    }

    revalidatePath('/', 'layout');
    return NextResponse.json(
      { profile: data },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
