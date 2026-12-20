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
  primary_color: '#0E1324',
  accent_color: '#FF6B00',
  tint_color: '#F3F8FF',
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
    github: '',
    instagram: '',
  },
};

function sanitizeHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

function normalizeRequiredText(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function normalizeOptionalText(value, fallback) {
  return typeof value === 'string' ? value.trim() : fallback;
}

function normalizeBooleanMap(defaults, rawObj) {
  const out = { ...defaults };
  if (!rawObj || typeof rawObj !== 'object') return out;
  for (const [k, v] of Object.entries(rawObj)) {
    if (typeof defaults[k] === 'boolean') {
      out[k] = typeof v === 'boolean' ? v : Boolean(v);
    } else if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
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

  const primary = sanitizeHexColor(
    row.brand_primary ?? row.primary_color ?? themeObj.primary,
    DEFAULT_SITE_SETTINGS.brand_primary
  );
  const accent = sanitizeHexColor(
    row.brand_accent ?? row.accent_color ?? themeObj.accent,
    DEFAULT_SITE_SETTINGS.brand_accent
  );
  const tint = sanitizeHexColor(
    row.brand_tint ?? row.tint_color ?? themeObj.tint,
    DEFAULT_SITE_SETTINGS.brand_tint
  );

  const rawMaxSwitches =
    rawCbt.max_tab_switches ??
    DEFAULT_SITE_SETTINGS.cbt_settings.max_tab_switches;
  const rawAutosave =
    rawCbt.autosave_seconds ??
    DEFAULT_SITE_SETTINGS.cbt_settings.autosave_seconds;

  return {
    id: 'global',
    site_name: normalizeRequiredText(
      row.site_name,
      DEFAULT_SITE_SETTINGS.site_name
    ),
    tagline: normalizeOptionalText(row.tagline, DEFAULT_SITE_SETTINGS.tagline),
    logo_url: normalizeRequiredText(
      row.logo_url,
      DEFAULT_SITE_SETTINGS.logo_url
    ),
    support_email: normalizeRequiredText(
      row.support_email,
      DEFAULT_SITE_SETTINGS.support_email
    ),
    footer_text: normalizeOptionalText(
      row.footer_text,
      DEFAULT_SITE_SETTINGS.footer_text
    ),
    hero_badge: normalizeOptionalText(
      row.hero_badge,
      DEFAULT_SITE_SETTINGS.hero_badge
    ),
    hero_title: normalizeRequiredText(
      row.hero_title,
      DEFAULT_SITE_SETTINGS.hero_title
    ),
    hero_subtitle: normalizeOptionalText(
      row.hero_subtitle,
      DEFAULT_SITE_SETTINGS.hero_subtitle
    ),
    hero_cta_text: normalizeRequiredText(
      row.hero_cta_text,
      DEFAULT_SITE_SETTINGS.hero_cta_text
    ),
    hero_cta_link: normalizeRequiredText(
      row.hero_cta_link,
      DEFAULT_SITE_SETTINGS.hero_cta_link
    ),
    announcement_enabled:
      typeof row.announcement_enabled === 'boolean'
        ? row.announcement_enabled
        : DEFAULT_SITE_SETTINGS.announcement_enabled,
    announcement_text: normalizeOptionalText(
      row.announcement_text,
      DEFAULT_SITE_SETTINGS.announcement_text
    ),
    announcement_link: normalizeOptionalText(
      row.announcement_link,
      DEFAULT_SITE_SETTINGS.announcement_link
    ),
    brand_primary: primary,
    brand_accent: accent,
    brand_tint: tint,
    primary_color: primary,
    accent_color: accent,
    tint_color: tint,
    feature_flags: normalizeBooleanMap(
      DEFAULT_SITE_SETTINGS.feature_flags,
      rawFlags
    ),
    cbt_settings: {
      ...DEFAULT_SITE_SETTINGS.cbt_settings,
      ...rawCbt,
      enforce_fullscreen:
        typeof rawCbt.enforce_fullscreen === 'boolean'
          ? rawCbt.enforce_fullscreen
          : DEFAULT_SITE_SETTINGS.cbt_settings.enforce_fullscreen,
      calculator_enabled:
        typeof rawCbt.calculator_enabled === 'boolean'
          ? rawCbt.calculator_enabled
          : DEFAULT_SITE_SETTINGS.cbt_settings.calculator_enabled,
      max_tab_switches: Math.max(
        1,
        Number.isFinite(Number(rawMaxSwitches))
          ? Math.floor(Number(rawMaxSwitches))
          : DEFAULT_SITE_SETTINGS.cbt_settings.max_tab_switches
      ),
      autosave_seconds: Math.max(
        5,
        Number.isFinite(Number(rawAutosave))
          ? Math.floor(Number(rawAutosave))
          : DEFAULT_SITE_SETTINGS.cbt_settings.autosave_seconds
      ),
    },
    social_links: {
      ...DEFAULT_SITE_SETTINGS.social_links,
      youtube: typeof rawSocials.youtube === 'string' ? rawSocials.youtube.trim() : '',
      telegram: typeof rawSocials.telegram === 'string' ? rawSocials.telegram.trim() : '',
      github: typeof rawSocials.github === 'string' ? rawSocials.github.trim() : '',
      instagram: typeof rawSocials.instagram === 'string' ? rawSocials.instagram.trim() : '',
    },
  };
}
