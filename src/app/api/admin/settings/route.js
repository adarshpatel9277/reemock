import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';
import {
  getSiteSettings,
  LIVE_SETTINGS_CACHE_HEADERS,
  normalizeSiteSettings,
} from '@/lib/siteSettings';
import { isAdminOrOwner } from '@/lib/rbac';
import { logSecurityEvent } from '@/lib/audit-log';
import { checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

function buildSettingsPayload(input, existingRow = null) {
  const mergedInput = existingRow
    ? {
        ...existingRow,
        ...input,
        feature_flags: {
          ...(existingRow.feature_flags || {}),
          ...(input?.feature_flags || {}),
        },
        cbt_settings: {
          ...(existingRow.cbt_settings || {}),
          ...(input?.cbt_settings || {}),
        },
        social_links: {
          ...(existingRow.social_links || {}),
          ...(input?.social_links || {}),
        },
      }
    : input;

  const normalized = normalizeSiteSettings(mergedInput);
  return {
    id: 'global',
    site_name: normalized.site_name,
    tagline: normalized.tagline,
    logo_url: normalized.logo_url,
    support_email: normalized.support_email,
    footer_text: normalized.footer_text,
    hero_badge: normalized.hero_badge,
    hero_title: normalized.hero_title,
    hero_subtitle: normalized.hero_subtitle,
    hero_cta_text: normalized.hero_cta_text,
    hero_cta_link: normalized.hero_cta_link,
    announcement_enabled: normalized.announcement_enabled,
    announcement_text: normalized.announcement_text,
    announcement_link: normalized.announcement_link,
    primary_color: normalized.brand_primary,
    accent_color: normalized.brand_accent,
    tint_color: normalized.brand_tint,
    feature_flags: normalized.feature_flags,
    cbt_settings: normalized.cbt_settings,
    social_links: normalized.social_links,
    updated_at: new Date().toISOString(),
  };
}

async function saveSiteSettings(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }

  const role = await getUserRole(supabase, user.id);
  if (!isAdminOrOwner(role)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }

  const limited = checkRateLimit(request, {
    key: 'admin-site-settings',
    limit: 30,
    windowMs: 60_000,
    userId: user.id,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload.' },
      { status: 400, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: existing } = await db
    .from('site_settings')
    .select('*')
    .eq('id', 'global')
    .maybeSingle();

  const fullPayload = buildSettingsPayload(body, existing);

  let payload = { ...fullPayload };
  if (existing && typeof existing === 'object') {
    const existingKeys = new Set(Object.keys(existing));
    payload = { id: 'global' };
    Object.entries(fullPayload).forEach(([key, val]) => {
      if (existingKeys.has(key)) {
        payload[key] = val;
      }
    });
  }

  let savedRow = null;
  let lastError = null;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const { data, error } = await db
      .from('site_settings')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (!error && data) {
      savedRow = data;
      lastError = null;
      break;
    }

    lastError = error || new Error('Database did not return saved settings row.');
    const msg = String(lastError.message || '');
    const match =
      msg.match(/column ["']?([a-zA-Z0-9_]+)["']?/i) ||
      msg.match(/Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i);
    const badCol = match?.[1];

    if (
      badCol &&
      badCol !== 'id' &&
      Object.prototype.hasOwnProperty.call(payload, badCol)
    ) {
      delete payload[badCol];
      continue;
    }
    break;
  }

  if (lastError || !savedRow) {
    return NextResponse.json(
      { error: lastError?.message || 'Failed to save site settings.' },
      { status: 500, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }

  await logSecurityEvent(db, {
    actorId: user.id,
    actorRole: role,
    action: 'settings_updated',
    targetType: 'site_settings',
    targetId: 'global',
    outcome: 'success',
    summary: 'Updated Site Customizer & Live Controls settings',
    metadata: {
      changed_keys: Object.keys(body && typeof body === 'object' ? body : {}).slice(0, 30),
    },
  });

  revalidateTag('site-settings', { expire: 0 });
  revalidatePath('/', 'layout');
  revalidatePath('/exams', 'layout');
  revalidatePath('/university', 'layout');
  revalidatePath('/batches');
  revalidatePath('/dashboard');
  revalidatePath('/admin/settings');

  return NextResponse.json(
    { settings: normalizeSiteSettings(savedRow), updatedAt: savedRow.updated_at || null },
    { headers: LIVE_SETTINGS_CACHE_HEADERS }
  );
}

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json(
    { settings },
    { headers: LIVE_SETTINGS_CACHE_HEADERS }
  );
}

export async function POST(request) {
  try {
    return await saveSiteSettings(request);
  } catch {
    return NextResponse.json(
      { error: 'Failed to update site settings.' },
      { status: 500, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }
}

export async function PATCH(request) {
  try {
    return await saveSiteSettings(request);
  } catch {
    return NextResponse.json(
      { error: 'Failed to update site settings.' },
      { status: 500, headers: LIVE_SETTINGS_CACHE_HEADERS }
    );
  }
}
