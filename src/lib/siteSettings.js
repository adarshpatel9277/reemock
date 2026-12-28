import { getSiteSettings } from '@/lib/cachedData';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
} from '@/lib/siteSettingsDefaults';

export { DEFAULT_SITE_SETTINGS, normalizeSiteSettings, getSiteSettings };

export const LIVE_SETTINGS_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};
