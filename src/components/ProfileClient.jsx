'use client';

import {
  useState,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Flame,
  KeyRound,
  Mail,
  Save,
  Trophy,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import UserAvatar from '@/components/UserAvatar';
import HoldToSignOutButton from '@/components/HoldToSignOutButton';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import {
  AVATAR_PRESETS,
  BANNER_PRESETS,
  resolveAvatarSrc,
  resolveBannerPreset,
} from '@/lib/avatarPresets';
import {
  COMPETITIVE_CATEGORIES,
  formatGoalLabel,
  normalizeIndianPhone,
  SEMESTERS,
  UNIVERSITY_COURSES,
} from '@/lib/onboarding';

const TARGET_EXAM_OPTIONS = [
  'SSC CGL',
  'SSC CHSL',
  'Banking PO/Clerk',
  'RRB NTPC',
  'UPPSC PCS',
  'UPSC CSE',
  'State Police',
  'Teaching/CTET',
  'JEE',
  'NEET',
  'CUET',
];

export default function ProfileClient({
  email,
  emailVerified,
  memberSince,
  isEmailAccount,
  initialProfile,
  stats,
}) {
  const router = useRouter();
  const settings = useSiteSettings();

  const [fullName, setFullName] = useState(initialProfile?.full_name || '');
  const [targetExam, setTargetExam] = useState(
    initialProfile?.target_exam || 'SSC CGL'
  );
  const [targetTrack, setTargetTrack] = useState(
    ['competitive', 'university', 'both'].includes(initialProfile?.target_track)
      ? initialProfile.target_track
      : 'competitive'
  );
  const [targetCategories, setTargetCategories] = useState(
    Array.isArray(initialProfile?.target_categories)
      ? initialProfile.target_categories
      : []
  );
  const [targetCourse, setTargetCourse] = useState(
    initialProfile?.target_course || ''
  );
  const [targetSemester, setTargetSemester] = useState(
    initialProfile?.target_semester ? Number(initialProfile.target_semester) : 1
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    initialProfile?.preferred_lang === 'hi' ? 'hi' : 'en'
  );
  const [phone, setPhone] = useState(initialProfile?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(
    resolveAvatarSrc(initialProfile?.avatar_url)
  );
  const [bannerPreset, setBannerPreset] = useState(
    resolveBannerPreset(initialProfile?.banner_preset).key
  );

  const [saving, setSaving] = useState(false);
  const [savingPreset, setSavingPreset] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const activeBanner = resolveBannerPreset(bannerPreset);

  const referralCode = initialProfile?.referral_code || '';
  const referralsEnabled = settings.feature_flags?.referral_enabled !== false;

  async function saveProfilePatch(patch) {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to update profile.');
    }
    return data?.profile;
  }

  async function handleSelectAvatar(nextAvatarPath) {
    setErrorMsg('');
    setStatusMsg('');
    setSavingPreset(nextAvatarPath);
    try {
      await saveProfilePatch({ avatar_url: nextAvatarPath });
      setAvatarUrl(nextAvatarPath);
      setStatusMsg('Avatar updated.');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'Could not update avatar.');
    } finally {
      setSavingPreset('');
    }
  }

  async function handleSelectBanner(nextBannerKey) {
    setErrorMsg('');
    setStatusMsg('');
    setSavingPreset(nextBannerKey);
    try {
      await saveProfilePatch({ banner_preset: nextBannerKey });
      setBannerPreset(nextBannerKey);
      setStatusMsg('Profile banner updated.');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'Could not update banner.');
    } finally {
      setSavingPreset('');
    }
  }

  async function handleSaveForm(e) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setErrorMsg('Full Name is required.');
      return;
    }

    const needsComp = targetTrack === 'competitive' || targetTrack === 'both';
    const needsUni = targetTrack === 'university' || targetTrack === 'both';
    const computedGoal = formatGoalLabel({
      target_track: targetTrack,
      target_categories: needsComp ? targetCategories : [],
      target_course: needsUni ? targetCourse : null,
      target_semester: needsUni ? targetSemester : null,
    });

    setSaving(true);
    try {
      await saveProfilePatch({
        full_name: trimmedName,
        target_exam: computedGoal || targetExam || null,
        target_track: targetTrack,
        target_categories: needsComp ? targetCategories : [],
        target_course: needsUni ? targetCourse || null : null,
        target_semester: needsUni ? targetSemester : null,
        preferred_language: preferredLanguage,
        preferred_lang: preferredLanguage,
        phone: phone.trim() ? normalizeIndianPhone(phone) : null,
      });

      const supabase = createClient();
      await supabase.auth.updateUser({
        data: { full_name: trimmedName },
      });

      if (computedGoal) setTargetExam(computedGoal);
      setStatusMsg('Profile settings saved successfully.');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyReferral() {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Header Card with Preset Banner */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="relative h-28 w-full overflow-hidden border-b border-slate-200 sm:h-32">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeBanner.path}
            alt={activeBanner.label}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
              <div className="-mt-14 shrink-0 rounded-full border-4 border-white bg-white shadow-sm">
                <UserAvatar src={avatarUrl} name={fullName || email} size={88} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#0E1324]">
                    {fullName || 'ReeMock Aspirant'}
                  </h1>
                  {targetExam && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#FF6B00]">
                      <Award className="h-3.5 w-3.5" />
                      <span>{targetExam}</span>
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span>{email}</span>
                    {emailVerified && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </span>
                  {memberSince && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Joined {memberSince}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Preset Avatar & Banner Pickers (0 Storage egress) */}
          <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Choose Preset Avatar
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarUrl === preset.path;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      disabled={Boolean(savingPreset)}
                      onClick={() => handleSelectAvatar(preset.path)}
                      title={preset.label}
                      className={`relative rounded-full p-0.5 transition disabled:opacity-60 ${
                        selected
                          ? 'ring-2 ring-[#FF6B00] ring-offset-2'
                          : 'ring-1 ring-slate-200 hover:ring-[#FF6B00]/60'
                      }`}
                    >
                      <UserAvatar src={preset.path} name={preset.label} size={44} />
                      {selected && (
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF6B00] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Choose Preset Banner
              </p>
              <div className="grid grid-cols-3 gap-2">
                {BANNER_PRESETS.map((preset) => {
                  const selected = bannerPreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      disabled={Boolean(savingPreset)}
                      onClick={() => handleSelectBanner(preset.key)}
                      title={preset.label}
                      className={`relative h-11 overflow-hidden rounded-md border transition disabled:opacity-60 ${
                        selected
                          ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30'
                          : 'border-slate-200 hover:border-[#FF6B00]/60'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.path}
                        alt={preset.label}
                        className="h-full w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF6B00] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 100% Real Performance Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 lg:grid-cols-4">
          <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Flame className="h-4 w-4 text-[#FF6B00]" />
              <span>Current Streak</span>
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0E1324]">
              {stats.streakDays} {stats.streakDays === 1 ? 'Day' : 'Days'}
            </p>
          </div>

          <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>Global Rank</span>
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0E1324]">
              {stats.globalRank ? `#${stats.globalRank}` : 'Unranked'}
            </p>
          </div>

          <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <ClipboardCheck className="h-4 w-4 text-blue-600" />
              <span>Tests Attempted</span>
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0E1324]">
              {stats.testsAttempted}
            </p>
          </div>

          <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              <span>Avg. Accuracy</span>
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0E1324]">
              {stats.avgAccuracy}%
            </p>
          </div>
        </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Editable Form + Account Box */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSaveForm}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
        >
          <h2 className="text-lg font-bold text-[#0E1324]">
            Personal &amp; Exam Preferences
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address (Read-only)
              </label>
              <input
                type="email"
                readOnly
                value={email}
                className="w-full cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Preferred Test Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone Number (Private)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                placeholder="9876543210"
                className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Preparation Track &amp; Goal
                </label>
                <div className="flex gap-1.5">
                  {[
                    { k: 'competitive', l: 'Competitive' },
                    { k: 'university', l: 'University' },
                    { k: 'both', l: 'Both' },
                  ].map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() => setTargetTrack(t.k)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                        targetTrack === t.k
                          ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                          : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>

              {(targetTrack === 'competitive' || targetTrack === 'both') && (
                <div className="flex flex-wrap gap-1.5">
                  {COMPETITIVE_CATEGORIES.map((cat) => {
                    const active = targetCategories.includes(cat.slug);
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() =>
                          setTargetCategories((prev) =>
                            prev.includes(cat.slug)
                              ? prev.filter((c) => c !== cat.slug)
                              : [...prev, cat.slug]
                          )
                        }
                        className={`rounded border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-[#0E1324] bg-[#0E1324] text-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-700 hover:border-[#0E1324]/40'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {(targetTrack === 'university' || targetTrack === 'both') && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={targetCourse}
                    onChange={(e) => setTargetCourse(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  >
                    <option value="">Select University Course</option>
                    {UNIVERSITY_COURSES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label} — {c.full}
                      </option>
                    ))}
                  </select>
                  <select
                    value={targetSemester}
                    onChange={(e) => setTargetSemester(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  >
                    {SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
              className="inline-flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>

        {/* Account & Referral Card */}
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[#0E1324]">Account</h2>

          {referralsEnabled && referralCode && (
            <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Your Referral Code
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="font-mono text-base font-extrabold text-[#0E1324]">
                  {referralCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyReferral}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:bg-slate-50"
                >
                  {copiedRef ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <Link
                href="/refer"
                className="mt-2 inline-block text-xs font-semibold text-[#FF6B00] hover:underline"
              >
                Open Refer &amp; Earn →
              </Link>
            </div>
          )}

          {isEmailAccount && (
            <Link
              href="/forgot-password"
              className="flex items-center justify-between rounded-md border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0E1324] transition hover:border-slate-300 hover:bg-slate-100"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-slate-500" />
                <span>Reset Password</span>
              </span>
              <span>→</span>
            </Link>
          )}

          <div className="border-t border-slate-100 pt-3">
            <HoldToSignOutButton className="w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
