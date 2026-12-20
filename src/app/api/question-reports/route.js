import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const ISSUE_TYPES = [
  'Wrong Answer Key',
  'Question Typo / Formatting',
  'Hindi Translation Issue',
  'Explanation Error',
  'Duplicate / Outdated',
  'Other',
];

const ISSUE_TYPE_SET = new Set(ISSUE_TYPES);
const MAX_DETAILS_LEN = 500;

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to report a question issue.' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const limited = checkRateLimit(request, {
      key: 'question-reports-post',
      limit: 20,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    let body;
    try {
      body = await request.json();
    } catch {
      return safeErrorResponse('Invalid request payload.', 400);
    }

    const questionId = String(body?.question_id || '').trim();
    const rawTestId = String(body?.test_id || body?.mock_test_id || '').trim();
    const issueType = String(body?.issue_type || '').trim();
    const details = String(body?.details || '').trim();

    if (!questionId) {
      return safeErrorResponse('Question ID is required.', 400);
    }
    if (!ISSUE_TYPE_SET.has(issueType)) {
      return safeErrorResponse('Please select a valid issue type.', 400);
    }
    if (details.length > MAX_DETAILS_LEN) {
      return safeErrorResponse(
        `Additional details must be ${MAX_DETAILS_LEN} characters or fewer.`,
        400
      );
    }

    const reason = details ? `${issueType}: ${details}` : issueType;
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    // Avoid duplicate open reports from the same user on the same question.
    const { data: existingOpen } = await db
      .from('question_reports')
      .select('id')
      .eq('user_id', user.id)
      .eq('question_id', questionId)
      .eq('status', 'open')
      .maybeSingle();

    if (existingOpen?.id) {
      return NextResponse.json(
        { ok: true, id: existingOpen.id, alreadyReported: true },
        { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const { data, error } = await db
      .from('question_reports')
      .insert({
        user_id: user.id,
        question_id: questionId,
        test_id: rawTestId || null,
        reason,
        status: 'open',
      })
      .select('id')
      .single();

    if (error || !data?.id) {
      return safeErrorResponse(
        error?.message || 'Failed to save your report. Please try again.',
        500
      );
    }

    revalidatePath('/admin');
    revalidatePath('/admin/reports');

    return NextResponse.json(
      { ok: true, id: data.id },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse(
      'Unexpected error while submitting report. Please try again.',
      500
    );
  }
}
