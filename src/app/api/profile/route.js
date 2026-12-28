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
      const rawPhone = body.phone ? String(body.phone).trim() : '';
      if (!rawPhone) {
        patch.phone = null;
      } else {
        const normalizedPhone = normalizeIndianPhone(rawPhone);
        if (!INDIAN_PHONE_RE.test(normalizedPhone)) {
          return safeErrorResponse(
            'Please enter a valid 10-digit Indian mobile number.',
            400
          );
        }
        patch.phone = normalizedPhone;
      }
    }

    if (body.preferred_lang === 'en' || body.preferred_lang === 'hi') {
      patch.preferred_lang = body.preferred_lang;
      patch.preferred_language = body.preferred_lang;
    }
    if (body.preferred_language === 'en' || body.preferred_language === 'hi') {
      patch.preferred_language = body.preferred_language;
      patch.preferred_lang = body.preferred_language;
    }

    if ('target_track' in body) {
      const rawTrack = String(body.target_track || '').toLowerCase();
      if (['competitive', 'university', 'both'].includes(rawTrack)) {
        patch.target_track = rawTrack;
      }
    }

    if ('target_categories' in body && Array.isArray(body.target_categories)) {
      patch.target_categories = Array.from(
        new Set(
          body.target_categories
            .map((s) => String(s || '').trim().toLowerCase())
            .filter((s) => ALLOWED_CATEGORY_SLUGS.has(s))
        )
      );
    }

    if ('target_course' in body) {
      const c = String(body.target_course || '').trim().toLowerCase();
      patch.target_course = ALLOWED_COURSE_SLUGS.has(c) ? c : null;
    }

    if ('target_semester' in body) {
      const s = Number(body.target_semester);
      patch.target_semester =
        Number.isInteger(s) && s >= 1 && s <= 6 ? s : null;
    }

    if (
      'target_track' in patch ||
      'target_categories' in patch ||
      'target_course' in patch ||
      'target_semester' in patch
    ) {
      const computedLabel = formatGoalLabel(patch);
      if (computedLabel) {
        patch.target_exam = computedLabel;
      }
    }

    if ('avatar_url' in body) {
      const presetPath = normalizeAvatarPreset(body.avatar_url);
      if (body.avatar_url && !presetPath) {
        return safeErrorResponse('Please select one of the preset avatars.', 400);
      }
      patch.avatar_url = presetPath || DEFAULT_AVATAR;
    }

    let nextBannerKey = null;
    if ('banner_preset' in body) {
      const bannerKey = normalizeBannerPreset(body.banner_preset);
      if (body.banner_preset && !bannerKey) {
        return safeErrorResponse('Please select one of the preset banners.', 400);
      }
      nextBannerKey = bannerKey || DEFAULT_BANNER;
      patch.banner_preset = nextBannerKey;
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

    const { data, error } = await runWithColumnFallback(patch, (safePatch) =>
      existing
        ? db
            .from('profiles')
            .update(safePatch)
            .eq('id', user.id)
            .select('id, full_name, avatar_url, target_exam, target_track, target_categories, target_course, target_semester, phone, preferred_lang, preferred_language, referral_code, created_at')
            .single()
        : db
            .from('profiles')
            .insert({ id: user.id, ...safePatch })
            .select('id, full_name, avatar_url, target_exam, target_track, target_categories, target_course, target_semester, phone, preferred_lang, preferred_language, referral_code, created_at')
            .single()
    );

    if (error) {
      return safeErrorResponse('Failed to update profile.', 500);
    }

    if (nextBannerKey) {
      await supabase.auth.updateUser({
        data: { banner_preset: nextBannerKey },
      }).catch(() => {});
    }

    revalidatePath('/', 'layout');
    return NextResponse.json(
      {
        profile: {
          ...data,
          banner_preset:
            nextBannerKey ||
            data?.banner_preset ||
            user.user_metadata?.banner_preset ||
            DEFAULT_BANNER,
        },
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
