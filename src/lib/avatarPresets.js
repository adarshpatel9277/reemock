export const DEFAULT_AVATAR = '/avatars/avatar-1.svg';
export const DEFAULT_BANNER = 'banner-1';

export const AVATAR_PRESETS = [
  { key: 'avatar-1', path: '/avatars/avatar-1.svg', label: 'Classic Blue' },
  { key: 'avatar-2', path: '/avatars/avatar-2.svg', label: 'Saffron Glow' },
  { key: 'avatar-3', path: '/avatars/avatar-3.svg', label: 'Emerald Focus' },
  { key: 'avatar-4', path: '/avatars/avatar-4.svg', label: 'Indigo Calm' },
  { key: 'avatar-5', path: '/avatars/avatar-5.svg', label: 'Obsidian Pro' },
  { key: 'avatar-6', path: '/avatars/avatar-6.svg', label: 'Teal Scholar' },
];

export const BANNER_PRESETS = [
  { key: 'banner-1', path: '/banners/banner-1.svg', label: 'Midnight Wave' },
  { key: 'banner-2', path: '/banners/banner-2.svg', label: 'Sunrise Mist' },
  { key: 'banner-3', path: '/banners/banner-3.svg', label: 'Mint Horizon' },
  { key: 'banner-4', path: '/banners/banner-4.svg', label: 'Indigo Grid' },
  { key: 'banner-5', path: '/banners/banner-5.svg', label: 'Slate Minimal' },
  { key: 'banner-6', path: '/banners/banner-6.svg', label: 'Teal Breeze' },
];

const AVATAR_BY_KEY = new Map(AVATAR_PRESETS.map((a) => [a.key, a.path]));
const AVATAR_PATHS = new Set(AVATAR_PRESETS.map((a) => a.path));
const BANNER_BY_KEY = new Map(BANNER_PRESETS.map((b) => [b.key, b]));

export function normalizeAvatarPreset(raw) {
  const val = String(raw || '').trim();
  if (AVATAR_PATHS.has(val)) return val;
  if (AVATAR_BY_KEY.has(val)) return AVATAR_BY_KEY.get(val);
  return null;
}

export function resolveAvatarSrc(raw) {
  return normalizeAvatarPreset(raw) || DEFAULT_AVATAR;
}

export function normalizeBannerPreset(raw) {
  const val = String(raw || '').trim();
  if (BANNER_BY_KEY.has(val)) return val;
  const matched = BANNER_PRESETS.find((b) => b.path === val);
  return matched ? matched.key : null;
}

export function resolveBannerPreset(raw) {
  const key = normalizeBannerPreset(raw) || DEFAULT_BANNER;
  return BANNER_BY_KEY.get(key) || BANNER_PRESETS[0];
}
