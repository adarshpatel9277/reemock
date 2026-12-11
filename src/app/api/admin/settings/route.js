import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';
import { getSiteSettings, normalizeSiteSettings } from '@/lib/siteSettings';
import { isAdminOrOwner } from '@/lib/rbac';
import { logAdminAction } from '@/lib/auditLog';

function buildSettingsPayload(input) {
  const normalized = normalizeSiteSettings(input);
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
    brand_primary: normalized.brand_primary,
    brand_accent: normalized.brand_accent,
    brand_tint: normalized.brand_tint,
    primary_color: normalized.brand_primary,
    accent_color: normalized.brand_accent,
    tint_color: normalized.brand_tint,
    theme: {
      primary: normalized.brand_primary,
      accent: normalized.brand_accent,
      tint: normalized.brand_tint,
    },
    theme_colors: {
      primary: normalized.brand_primary,
      accent: normalized.brand_accent,
      tint: normalized.brand_tint,
    },
    feature_flags: normalized.feature_flags,
    cbt_settings: normalized.cbt_settings,
    social_links: normalized.social_links,
  };
}

async function saveSiteSettings(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const role = await getUserRole(supabase, user.id);
  if (!isAdminOrOwner(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: existing } = await db
    .from('site_settings')
    .select('*')
    .eq('id', 'global')
    .maybeSingle();

  const fullPayload = buildSettingsPayload(body);

  // If existing row shows exact schema columns, filter payload to known columns first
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

  // Retry cleanly if any speculative column name does not exist in site_settings
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { data, error } = await db
      .from('site_settings')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (!error) {
      savedRow = data;
      lastError = null;
      break;
    }

    lastError = error;
    const msg = String(error.message || '');
    const match =
      msg.match(/column ["']?([a-zA-Z0-9_]+)["']?/i) ||
      msg.match(/Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i);
    const badCol = match?.[1];

    if (badCol && badCol !== 'id' && Object.prototype.hasOwnProperty.call(payload, badCol)) {
      delete payload[badCol];
      continue;
    }
    break;
  }

  if (lastError && !savedRow) {
    return NextResponse.json(
      { error: lastError.message || 'Failed to update site settings' },
      { status: 500 }
    );
  }

  await logAdminAction(db, {
    actorId: user.id,
    actorRole: role,
    action: 'settings_updated',
    entityType: 'site_settings',
    entityId: 'global',
    summary: 'Updated site branding, feature toggles, or CBT rules',
  });

  revalidateTag('site-settings', { expire: 0 });
  revalidatePath('/', 'layout');

  return NextResponse.json({
    settings: normalizeSiteSettings(savedRow || fullPayload),
  });
}

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function POST(request) {
  try {
    return await saveSiteSettings(request);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update site settings' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    return await saveSiteSettings(request);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update site settings' },
      { status: 500 }
    );
  }
}
