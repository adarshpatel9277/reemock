'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Megaphone,
  Palette,
  RotateCcw,
  Save,
  Share2,
  Shield,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { DEFAULT_SITE_SETTINGS } from '@/lib/siteSettingsDefaults';

const FEATURE_TOGGLES = [
  {
    key: 'payments_enabled',
    label: 'Direct UPI Paid Checkout',
    desc: 'Direct UPI QR & 12-digit UTR checkout is active on /batches.',
  },
  {
    key: 'free_trial_enabled',
    label: '24-Hour Free Trial Pass',
    desc: 'Allow eligible students to activate a 1-day free All-Access Trial.',
  },
  {
    key: 'referral_enabled',
    label: 'Refer & Earn Program',
    desc: 'Enable /refer sharing & +7 bonus days per friend referral.',
  },
  {
    key: 'leaderboard_enabled',
    label: 'All-India Leaderboard',
    desc: 'Show /leaderboard rankings in Navbar, Sidebar & public views.',
  },
  {
    key: 'daily_quiz_enabled',
    label: 'Daily Free Quiz',
    desc: 'Show /daily-quiz mini-quizzes and Dashboard highlight card.',
  },
  {
    key: 'live_mocks_enabled',
    label: 'All-India Live Tests',
    desc: 'Enable /live countdown schedule and live mock test badges.',
  },
  {
    key: 'pyq_library_enabled',
    label: 'Question-Only PYQ Library',
    desc: 'Show /pyq year-wise previous question papers in CBT mode.',
  },
  {
    key: 'google_login_enabled',
    label: 'Continue with Google OAuth',
    desc: 'Show Google Sign-In button on /login and /signup screens.',
  },
  {
    key: 'maintenance_mode',
    label: 'Maintenance Mode (Non-Admins)',
    desc: 'Temporarily lock public & student pages while keeping /admin active.',
    danger: true,
  },
];

export default function AdminSettingsClient({ initialSettings }) {
  const router = useRouter();
  const [form, setForm] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateFeatureFlag(key, value) {
    setForm((prev) => ({
      ...prev,
      feature_flags: {
        ...prev.feature_flags,
        [key]: value,
      },
    }));
  }

  function updateCbtSetting(key, value) {
    setForm((prev) => ({
      ...prev,
      cbt_settings: {
        ...prev.cbt_settings,
        [key]: value,
      },
    }));
  }

  function updateSocialLink(key, value) {
    setForm((prev) => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [key]: value,
      },
    }));
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setStatusMsg('');

    const allowed = [
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml',
    ];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, WebP, or SVG logo.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Logo file must be 2MB or smaller.');
      return;
    }

    setUploadingLogo(true);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const filePath = `logo-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('site-assets')
        .upload(filePath, file, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadErr) {
        setErrorMsg(`Logo upload failed: ${uploadErr.message}`);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('site-assets').getPublicUrl(filePath);

      updateField('logo_url', publicUrl);
      setStatusMsg(
        'Logo uploaded to site-assets. Click "Save & Publish Live" to apply across the site.'
      );
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  function handleResetColors() {
    setForm((prev) => ({
      ...prev,
      brand_primary: DEFAULT_SITE_SETTINGS.brand_primary,
      brand_accent: DEFAULT_SITE_SETTINGS.brand_accent,
      brand_tint: DEFAULT_SITE_SETTINGS.brand_tint,
    }));
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not save site settings.');
        return;
      }

      if (data?.settings) {
        setForm(data.settings);
      }
      setStatusMsg('Saved & Live!');
      router.refresh();
    } catch {
      setErrorMsg('Network error while publishing settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSaveSettings} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Site Customizer &amp; Live Controls
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Update branding, logo, homepage hero copy, theme palette, feature
            toggles, CBT rules, and social links in real time.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EA580C] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Publishing...' : 'Save & Publish Live'}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{statusMsg}</span>
          </div>
          {statusMsg === 'Saved & Live!' && (
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-emerald-900 underline underline-offset-2 hover:text-[#FF6B00]"
            >
              Preview Live Site ↗
            </a>
          )}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Branding & Logo */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
          <Sparkles className="h-4 w-4 text-[#FF6B00]" />
          <span>Branding &amp; Logo</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Site Name
            </label>
            <input
              type="text"
              required
              value={form.site_name}
              onChange={(e) => updateField('site_name', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Tagline
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Support Email
            </label>
            <input
              type="email"
              value={form.support_email}
              onChange={(e) => updateField('support_email', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Footer Text
            </label>
            <input
              type="text"
              value={form.footer_text}
              onChange={(e) => updateField('footer_text', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={form.logo_url || '/logo.png'}
              alt="Logo preview"
              draggable={false}
              className="h-full w-full select-none object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Logo Image URL (or upload directly to `site-assets`)
            </label>
            <input
              type="text"
              value={form.logo_url}
              onChange={(e) => updateField('logo_url', e.target.value)}
              placeholder="/logo.png"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0E1324] focus:border-[#FF6B00] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]">
              <ImagePlus className="h-4 w-4" />
              <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoUpload}
                disabled={uploadingLogo}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => updateField('logo_url', '/logo.png')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset Default
            </button>
          </div>
        </div>
      </section>

      {/* 2. Homepage Hero & Announcement Bar */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
          <Megaphone className="h-4 w-4 text-[#FF6B00]" />
          <span>Homepage Hero &amp; Announcement Bar</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Hero Pill Badge
            </label>
            <input
              type="text"
              value={form.hero_badge}
              onChange={(e) => updateField('hero_badge', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Hero Title
            </label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => updateField('hero_title', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={form.hero_subtitle}
              onChange={(e) => updateField('hero_subtitle', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Hero Primary CTA Text
            </label>
            <input
              type="text"
              value={form.hero_cta_text}
              onChange={(e) => updateField('hero_cta_text', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Hero Primary CTA Route
            </label>
            <input
              type="text"
              value={form.hero_cta_link}
              onChange={(e) => updateField('hero_cta_link', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-blue-100 bg-[#F3F8FF] p-4">
          <label className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#0E1324]">
                Top Announcement Banner
              </p>
              <p className="text-xs text-slate-600">
                Displays a slim clickable banner above the header across all
                pages.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.announcement_enabled)}
              onChange={(e) =>
                updateField('announcement_enabled', e.target.checked)
              }
              className="h-5 w-5 accent-[#FF6B00]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={form.announcement_text}
              onChange={(e) => updateField('announcement_text', e.target.value)}
              placeholder="Announcement text (e.g. SSC CGL 2025 All-India Live Test this Sunday!)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:outline-none"
            />
            <input
              type="text"
              value={form.announcement_link}
              onChange={(e) => updateField('announcement_link', e.target.value)}
              placeholder="Target URL (e.g. /live)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. Theme Colors */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
            <Palette className="h-4 w-4 text-[#FF6B00]" />
            <span>Theme Color Palette</span>
          </h2>
          <button
            type="button"
            onClick={handleResetColors}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to ReeMock Default</span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              key: 'brand_primary',
              label: 'Primary Navy (--brand-primary)',
            },
            {
              key: 'brand_accent',
              label: 'Accent Orange (--brand-accent)',
            },
            {
              key: 'brand_tint',
              label: 'Soft Tint (--brand-tint)',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
            >
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                {item.label}
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={form[item.key]}
                  onChange={(e) => updateField(item.key, e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={form[item.key]}
                  onChange={(e) => updateField(item.key, e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-[#0E1324] uppercase focus:border-[#FF6B00] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Feature ON/OFF Switches */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
          <Sliders className="h-4 w-4 text-[#FF6B00]" />
          <span>Feature ON / OFF Switches</span>
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_TOGGLES.map((item) => {
            const enabled = Boolean(form.feature_flags?.[item.key]);
            return (
              <label
                key={item.key}
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                  item.danger && enabled
                    ? 'border-rose-300 bg-rose-50'
                    : enabled
                      ? 'border-orange-200 bg-[#FFFDFB]'
                      : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0E1324]">
                    {item.label}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) =>
                    updateFeatureFlag(item.key, e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF6B00]"
                />
              </label>
            );
          })}
        </div>
      </section>

      {/* 5. CBT Exam Room Controls */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
          <Shield className="h-4 w-4 text-[#FF6B00]" />
          <span>CBT Exam Room Rules</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <span className="text-xs font-bold text-[#0E1324]">
              Enforce Fullscreen
            </span>
            <input
              type="checkbox"
              checked={form.cbt_settings?.enforce_fullscreen !== false}
              onChange={(e) =>
                updateCbtSetting('enforce_fullscreen', e.target.checked)
              }
              className="h-4 w-4 accent-[#FF6B00]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <span className="text-xs font-bold text-[#0E1324]">
              On-Screen Calculator
            </span>
            <input
              type="checkbox"
              checked={form.cbt_settings?.calculator_enabled !== false}
              onChange={(e) =>
                updateCbtSetting('calculator_enabled', e.target.checked)
              }
              className="h-4 w-4 accent-[#FF6B00]"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              Max Tab Warnings
            </label>
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#FF6B00]">
              <input
                type="number"
                min={1}
                max={20}
                value={form.cbt_settings?.max_tab_switches ?? 3}
                onChange={(e) =>
                  updateCbtSetting(
                    'max_tab_switches',
                    Math.max(1, Number(e.target.value) || 3)
                  )
                }
                className="w-full bg-transparent px-2.5 py-1.5 text-sm font-bold text-[#0E1324] focus:outline-none"
              />
              <span className="border-l border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                Warnings
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Auto-submits test once student exceeds tab switch limit.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              Auto-Save Interval
            </label>
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#FF6B00]">
              <input
                type="number"
                min={5}
                max={120}
                value={form.cbt_settings?.autosave_seconds ?? 15}
                onChange={(e) =>
                  updateCbtSetting(
                    'autosave_seconds',
                    Math.max(5, Number(e.target.value) || 15)
                  )
                }
                className="w-full bg-transparent px-2.5 py-1.5 text-sm font-bold text-[#0E1324] focus:outline-none"
              />
              <span className="border-l border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                Sec
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Draft answers saved locally at this frequency.
            </p>
          </div>
        </div>
      </section>

      {/* 6. Social Links */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
          <Share2 className="h-4 w-4 text-[#FF6B00]" />
          <span>Social &amp; Community Links</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@...' },
            { key: 'telegram', label: 'Telegram URL', placeholder: 'https://t.me/...' },
            { key: 'github', label: 'GitHub URL', placeholder: 'https://github.com/...' },
            { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
          ].map((soc) => (
            <div key={soc.key}>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {soc.label}
              </label>
              <input
                type="url"
                value={form.social_links?.[soc.key] || ''}
                onChange={(e) => updateSocialLink(soc.key, e.target.value)}
                placeholder={soc.placeholder}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EA580C] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Publishing...' : 'Save & Publish Live'}</span>
        </button>
      </div>
    </form>
  );
}
