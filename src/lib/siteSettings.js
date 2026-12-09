import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from '@/lib/siteSettingsDefaults';

export { DEFAULT_SITE_SETTINGS, normalizeSiteSettings };

export const getSiteSettings = cache(async () => {
  try {
    const db = hasServiceRoleKey() ? createAdminClient() : await createClient();
    const { data, error } = await db
      .from('site_settings')
      .select('*')
      .eq('id', 'global')
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_SITE_SETTINGS;
    }

    return normalizeSiteSettings(data);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});
