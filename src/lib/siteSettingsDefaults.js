export const DEFAULT_SITE_SETTINGS = {
  id: 'global',
  site_name: 'ReeMock',
  tagline: 'Zero Noise. Pure Practice.',
  logo_url: '/logo.png',
  support_email: 'support@reemock.in',
  footer_text: 'Practice. Prepare. Perform.',
  hero_badge: 'Zero Noise. Pure Practice.',
  hero_title: 'Your Exam. Your Preparation.',
  hero_subtitle: 'Practice smarter. Prepare better. Perform with confidence.',
  hero_cta_text: 'Explore Mock Tests',
  hero_cta_link: '/mocks',
  announcement_enabled: false,
  announcement_text: '',
  announcement_link: '/mocks',
  brand_primary: '#0E1324',
  brand_accent: '#FF6B00',
  brand_tint: '#F3F8FF',
  feature_flags: {
    payments_enabled: false,
    free_trial_enabled: true,
    referral_enabled: true,
    leaderboard_enabled: true,
    daily_quiz_enabled: true,
    live_mocks_enabled: true,
    pyq_library_enabled: true,
    google_login_enabled: true,
    maintenance_mode: false,
  },
  cbt_settings: {
    enforce_fullscreen: true,
    max_tab_switches: 3,
    calculator_enabled: true,
    autosave_seconds: 15,
  },
  social_links: {
    youtube: '',
    telegram: '',
    github: 'https://github.com/adarshpatel9277/reemock',
    instagram: '',
  },
};

function sanitizeHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

export function normalizeSiteSettings(raw) {
  const row = raw && typeof raw === 'object' ? raw : {};
  const themeObj =
    (row.theme && typeof row.theme === 'object' && row.theme) ||
    (row.theme_colors && typeof row.theme_colors === 'object' && row.theme_colors) ||
    {};

  const rawFlags =
    row.feature_flags && typeof row.feature_flags === 'object'
      ? row.feature_flags
      : {};
  const rawCbt =
    row.cbt_settings && typeof row.cbt_settings === 'object'
      ? row.cbt_settings
      : {};
  const rawSocials =
    row.social_links && typeof row.social_links === 'object'
      ? row.social_links
      : {};

  return {
    id: 'global',
    site_name:
      typeof row.site_name === 'string' && row.site_name.trim()
        ? row.site_name.trim()
        : DEFAULT_SITE_SETTINGS.site_name,
    tagline:
      typeof row.tagline === 'string' && row.tagline.trim()
        ? row.tagline.trim()
        : DEFAULT_SITE_SETTINGS.tagline,
    logo_url:
      typeof row.logo_url === 'string' && row.logo_url.trim()
        ? row.logo_url.trim()
        : DEFAULT_SITE_SETTINGS.logo_url,
    support_email:
      typeof row.support_email === 'string' && row.support_email.trim()
        ? row.support_email.trim()
        : DEFAULT_SITE_SETTINGS.support_email,
    footer_text:
      typeof row.footer_text === 'string' && row.footer_text.trim()
        ? row.footer_text.trim()
        : DEFAULT_SITE_SETTINGS.footer_text,
    hero_badge:
      typeof row.hero_badge === 'string' && row.hero_badge.trim()
        ? row.hero_badge.trim()
        : DEFAULT_SITE_SETTINGS.hero_badge,
    hero_title:
      typeof row.hero_title === 'string' && row.hero_title.trim()
        ? row.hero_title.trim()
        : DEFAULT_SITE_SETTINGS.hero_title,
    hero_subtitle:
      typeof row.hero_subtitle === 'string' && row.hero_subtitle.trim()
        ? row.hero_subtitle.trim()
        : DEFAULT_SITE_SETTINGS.hero_subtitle,
    hero_cta_text:
      typeof row.hero_cta_text === 'string' && row.hero_cta_text.trim()
        ? row.hero_cta_text.trim()
        : DEFAULT_SITE_SETTINGS.hero_cta_text,
    hero_cta_link:
      typeof row.hero_cta_link === 'string' && row.hero_cta_link.trim()
        ? row.hero_cta_link.trim()
        : DEFAULT_SITE_SETTINGS.hero_cta_link,
    announcement_enabled: Boolean(row.announcement_enabled),
    announcement_text:
      typeof row.announcement_text === 'string' ? row.announcement_text : '',
    announcement_link:
      typeof row.announcement_link === 'string' && row.announcement_link.trim()
        ? row.announcement_link.trim()
        : DEFAULT_SITE_SETTINGS.announcement_link,
    brand_primary: sanitizeHexColor(
      row.brand_primary || row.primary_color || themeObj.primary,
      DEFAULT_SITE_SETTINGS.brand_primary
    ),
    brand_accent: sanitizeHexColor(
      row.brand_accent || row.accent_color || themeObj.accent,
      DEFAULT_SITE_SETTINGS.brand_accent
    ),
    brand_tint: sanitizeHexColor(
      row.brand_tint || row.tint_color || themeObj.tint,
      DEFAULT_SITE_SETTINGS.brand_tint
    ),
    feature_flags: {
      ...DEFAULT_SITE_SETTINGS.feature_flags,
      ...rawFlags,
    },
    cbt_settings: {
      ...DEFAULT_SITE_SETTINGS.cbt_settings,
      ...rawCbt,
      max_tab_switches: Math.max(
        1,
        Number(
          rawCbt.max_tab_switches ??
            DEFAULT_SITE_SETTINGS.cbt_settings.max_tab_switches
        )
      ),
      autosave_seconds: Math.max(
        5,
        Number(
          rawCbt.autosave_seconds ??
            DEFAULT_SITE_SETTINGS.cbt_settings.autosave_seconds
        )
      ),
    },
    social_links: {
      ...DEFAULT_SITE_SETTINGS.social_links,
      ...rawSocials,
    },
  };
}
