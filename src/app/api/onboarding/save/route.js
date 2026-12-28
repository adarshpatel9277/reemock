import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  ALLOWED_CATEGORY_SLUGS,
  ALLOWED_COURSE_SLUGS,
  formatGoalLabel,
  INDIAN_PHONE_RE,
  normalizeIndianPhone,
} from '@/lib/onboarding';
import {
  DEFAULT_AVATAR,
  DEFAULT_BANNER,
  normalizeAvatarPreset,
  normalizeBannerPreset,
} from '@/lib/avatarPresets';
import { runWithColumnFallback } from '@/lib/dbSafe';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return safeErrorResponse('Unauthorized', 401);
    }

    const limited = checkRateLimit(request, {
      key: 'onboarding-save',
      limit: 20,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    let body;
    try {
      body = await request.json();
    } catch {
      return safeErrorResponse('Invalid request body.', 400);
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    if (body?.skip === true) {
      const { data: skipped, error: skipErr } = await db
        .from('profiles')
        .upsert(
          { id: user.id, onboarding_completed: true },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (skipErr) {
        return safeErrorResponse('Could not update onboarding status.', 500);
      }

      revalidatePath('/dashboard');
      revalidatePath('/profile');
      revalidatePath('/onboarding');
      return NextResponse.json(
        { ok: true, profile: skipped },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const fullName = String(body?.fullName || '').trim().slice(0, 120);
    if (fullName.length < 2) {
      return safeErrorResponse('Please enter your full name.', 400);
    }

    const rawPhone = String(body?.phone || '').trim();
    const normalizedPhone = rawPhone ? normalizeIndianPhone(rawPhone) : '';
    if (normalizedPhone && !INDIAN_PHONE_RE.test(normalizedPhone)) {
      return safeErrorResponse(
        'Please enter a valid 10-digit Indian mobile number.',
        400
      );
    }

    const preferredLanguage = body?.preferredLanguage === 'hi' ? 'hi' : 'en';
    const rawTrack = String(body?.targetTrack || 'competitive').toLowerCase();
    const targetTrack = ['competitive', 'university', 'both'].includes(rawTrack)
      ? rawTrack
      : 'competitive';

    const targetCategories =
      targetTrack === 'competitive' || targetTrack === 'both'
        ? Array.from(
            new Set(
              (Array.isArray(body?.targetCategories)
                ? body.targetCategories
                : []
              )
                .map((s) => String(s || '').trim().toLowerCase())
                .filter((s) => ALLOWED_CATEGORY_SLUGS.has(s))
            )
          )
        : [];

    const rawCourse = String(body?.targetCourse || '').trim().toLowerCase();
    const targetCourse =
      (targetTrack === 'university' || targetTrack === 'both') &&
      ALLOWED_COURSE_SLUGS.has(rawCourse)
        ? rawCourse
        : null;

    const rawSem = Number(body?.targetSemester);
    const targetSemester =
      (targetTrack === 'university' || targetTrack === 'both') &&
      Number.isInteger(rawSem) &&
      rawSem >= 1 &&
      rawSem <= 6
        ? rawSem
        : null;

    if (
      (targetTrack === 'competitive' || targetTrack === 'both') &&
      targetCategories.length === 0
    ) {
      return safeErrorResponse(
        'Please select at least one competitive exam category.',
        400
      );
    }

    if (
      (targetTrack === 'university' || targetTrack === 'both') &&
      (!targetCourse || !targetSemester)
    ) {
      return safeErrorResponse(
        'Please select both your university course and semester.',
        400
      );
    }

    const targetExamLabel = formatGoalLabel({
      target_track: targetTrack,
      target_categories: targetCategories,
      target_course: targetCourse,
      target_semester: targetSemester,
    });

    const avatarUrl = normalizeAvatarPreset(body?.avatarUrl) || DEFAULT_AVATAR;
    const bannerPreset = normalizeBannerPreset(body?.bannerPreset) || DEFAULT_BANNER;

    const patch = {
      id: user.id,
      full_name: fullName,
      avatar_url: avatarUrl,
      banner_preset: bannerPreset,
      phone: normalizedPhone || null,
      preferred_language: preferredLanguage,
      preferred_lang: preferredLanguage,
      target_track: targetTrack,
      target_categories: targetCategories,
      target_course: targetCourse,
      target_semester: targetSemester,
      target_exam: targetExamLabel || null,
      onboarding_completed: true,
    };

    const { data, error } = await runWithColumnFallback(patch, (safePatch) =>
      db
        .from('profiles')
        .upsert(safePatch, { onConflict: 'id' })
        .select('id, full_name, avatar_url, target_exam, target_track, target_categories, target_course, target_semester, phone, preferred_lang, preferred_language, onboarding_completed')
        .single()
    );

    if (error) {
      return safeErrorResponse('Could not save onboarding preferences.', 500);
    }

    await supabase.auth
      .updateUser({ data: { banner_preset: bannerPreset } })
      .catch(() => {});

    revalidatePath('/dashboard');
    revalidatePath('/profile');
    revalidatePath('/onboarding');
    revalidatePath('/', 'layout');

    return NextResponse.json(
      { ok: true, profile: { ...data, banner_preset: bannerPreset } },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse('Unexpected error saving onboarding.', 500);
  }
}
