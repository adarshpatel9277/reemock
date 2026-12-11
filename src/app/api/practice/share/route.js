import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export async function POST(request) {
  try {
    const body = await request.json();
    const questionIds = Array.isArray(body?.questionIds) ? body.questionIds : [];
    const configJson = body?.configJson || {};
    const title = String(body?.title || 'Shared ReeMock Practice Set').trim();

    if (questionIds.length === 0) {
      return NextResponse.json(
        { error: 'Cannot share an empty practice test.' },
        { status: 400 }
      );
    }

    const [supabase, user] = await Promise.all([
      createClient(),
      getCachedUser(),
    ]);
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const shareCode = crypto.randomBytes(4).toString('hex');

    const { data, error } = await db
      .from('shared_custom_tests')
      .insert({
        share_code: shareCode,
        created_by: user?.id || null,
        title,
        config_json: configJson,
        question_ids: questionIds,
      })
      .select('id, share_code')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error:
            error.message ||
            'Could not save shared practice test. Ensure shared_custom_tests migration is applied.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        shareCode: data.share_code,
        shareUrl: `/practice/shared/${data.share_code}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to create shareable practice link.' },
      { status: 500 }
    );
  }
}
