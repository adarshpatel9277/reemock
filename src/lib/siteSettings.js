import { cache } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { withTimeout } from '@/lib/async';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from '@/lib/siteSettingsDefaults';

export { DEFAULT_SITE_SETTINGS, normalizeSiteSettings };

export const LIVE_SETTINGS_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

// Exact columns present in live public.site_settings (never include non-existent columns that fail PostgREST select).
const SITE_SETTINGS_COLUMNS =
  'id, site_name, tagline, logo_url, support_email, footer_text, hero_badge, hero_title, hero_subtitle, hero_cta_text, hero_cta_link, announcement_enabled, announcement_text, announcement_link, primary_color, accent_color, tint_color, social_links, feature_flags, cbt_settings, updated_at';

function getCookielessClient() {
  if (hasServiceRoleKey()) {
    return createAdminClient();
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes('your-project-ref')) {
    return null;
  }
  return createSupabaseClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
    },
  });
}

async function fetchLiveSiteSettings() {
  noStore();
  try {
    const db = getCookielessClient();
    if (!db) {
      return DEFAULT_SITE_SETTINGS;
    }

    let result = await withTimeout(
      db
        .from('site_settings')
        .select(SITE_SETTINGS_COLUMNS)
        .eq('id', 'global')
        .maybeSingle(),
      4500,
      { data: null, error: null }
    );

    if (result?.error) {
      result = await withTimeout(
        db.from('site_settings').select('*').eq('id', 'global').maybeSingle(),
        4500,
        { data: null, error: null }
      );
    }

    if (!result || result.error || !result.data) {
      return DEFAULT_SITE_SETTINGS;
    }

    return normalizeSiteSettings(result.data);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export const getSiteSettings = cache(async () => fetchLiveSiteSettings());
