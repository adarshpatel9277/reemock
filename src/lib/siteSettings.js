import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { withTimeout } from '@/lib/async';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from '@/lib/siteSettingsDefaults';

export { DEFAULT_SITE_SETTINGS, normalizeSiteSettings };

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
  });
}

const fetchCachedSiteSettings = unstable_cache(
  async () => {
    try {
      const db = getCookielessClient();
      if (!db) {
        return DEFAULT_SITE_SETTINGS;
      }

      const result = await withTimeout(
        db
          .from('site_settings')
          .select(
            'id, site_name, tagline, logo_url, support_email, footer_text, hero_badge, hero_title, hero_subtitle, hero_cta_text, hero_cta_link, announcement_enabled, announcement_text, announcement_link, brand_primary, brand_accent, brand_tint, primary_color, accent_color, tint_color, theme, theme_colors, feature_flags, cbt_settings, social_links'
          )
          .eq('id', 'global')
          .maybeSingle(),
        4500,
        { data: null, error: null }
      );

      if (!result || result.error || !result.data) {
        return DEFAULT_SITE_SETTINGS;
      }

      return normalizeSiteSettings(result.data);
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  },
  ['site-settings-global'],
  {
    revalidate: 300,
    tags: ['site-settings'],
  }
);

export const getSiteSettings = cache(async () => fetchCachedSiteSettings());
