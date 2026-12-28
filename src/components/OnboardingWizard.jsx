'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  Target,
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import UserAvatar from '@/components/UserAvatar';
import {
  AVATAR_PRESETS,
  BANNER_PRESETS,
  DEFAULT_AVATAR,
  DEFAULT_BANNER,
  resolveAvatarSrc,
  resolveBannerPreset,
} from '@/lib/avatarPresets';
import {
  COMPETITIVE_CATEGORIES,
  INDIAN_PHONE_RE,
  normalizeIndianPhone,
  SEMESTERS,
  UNIVERSITY_COURSES,
} from '@/lib/onboarding';

const TRACK_OPTIONS = [
  {
    key: 'competitive',
    title: 'Competitive Exams',
    desc: 'SSC, Police, Railways, Banking, UPSC, Teaching, Defence & more.',
    Icon: Target,
  },
  {
    key: 'university',
    title: 'University (NEP-2020)',
    desc: 'B.A., B.Sc., B.C.A., B.Com., B.B.A. across Semesters 1–6.',
    Icon: GraduationCap,
  },
  {
    key: 'both',
    title: 'Both Tracks',
    desc: 'Prepare for competitive exams alongside your degree semester.',
    Icon: Layers,
  },
];

export default function OnboardingWizard({ initialProfile = {} }) {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [fullName, setFullName] = useState(initialProfile.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(
    resolveAvatarSrc(initialProfile.avatarUrl) || DEFAULT_AVATAR
  );
  const [bannerPreset, setBannerPreset] = useState(
    resolveBannerPreset(initialProfile.bannerPreset)?.key || DEFAULT_BANNER
  );
  const [phone, setPhone] = useState(
    normalizeIndianPhone(initialProfile.phone || '')
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    initialProfile.preferredLanguage === 'hi' ? 'hi' : 'en'
  );
  const [targetTrack, setTargetTrack] = useState(
    ['competitive', 'university', 'both'].includes(initialProfile.targetTrack)
      ? initialProfile.targetTrack
      : 'competitive'
  );
  const [targetCategories, setTargetCategories] = useState(
    Array.isArray(initialProfile.targetCategories)
      ? initialProfile.targetCategories
      : []
  );
  const [targetCourse, setTargetCourse] = useState(
    initialProfile.targetCourse || ''
  );
  const [targetSemester, setTargetSemester] = useState(
    initialProfile.targetSemester ? Number(initialProfile.targetSemester) : 1
  );

  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const needsCompetitive =
    targetTrack === 'competitive' || targetTrack === 'both';
  const needsUniversity =
    targetTrack === 'university' || targetTrack === 'both';

  function toggleCategory(slug) {
    setTargetCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  }

  function handleNext() {
    setErrorMsg('');
    if (step === 1) {
      if (fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      const cleanPhone = phone.trim();
      if (cleanPhone && !INDIAN_PHONE_RE.test(cleanPhone)) {
        setErrorMsg('Enter a valid 10-digit Indian mobile number starting with 6–9.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
    }
  }

  async function handleFinish(skip = false) {
    setErrorMsg('');
    if (!skip) {
      if (needsCompetitive && targetCategories.length === 0) {
        setErrorMsg('Select at least one competitive exam category.');
        return;
      }
      if (needsUniversity && (!targetCourse || !targetSemester)) {
        setErrorMsg('Select both your university course and semester.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = skip
        ? { skip: true }
        : {
            fullName: fullName.trim(),
            avatarUrl,
            bannerPreset,
            phone: phone.trim(),
            preferredLanguage,
            targetTrack,
            targetCategories,
            targetCourse: needsUniversity ? targetCourse : null,
            targetSemester: needsUniversity ? targetSemester : null,
          };

      const res = await fetch('/api/onboarding/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not save your preferences.');
        setSaving(false);
        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setErrorMsg('Network error while saving your preferences.');
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <ReeMockLogo href="/" size="sm" />
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(true)}
            className="text-xs font-semibold text-slate-500 transition hover:text-[#0E1324] disabled:opacity-50"
          >
            Skip for now
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
          {/* Step Progress Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B00]">
                Step {step} of 3
              </p>
              <h1 className="mt-1 text-xl font-extrabold text-[#0E1324] sm:text-2xl">
                {step === 1
                  ? 'Confirm your details'
                  : step === 2
                    ? 'What are you preparing for?'
                    : 'Select your target exam(s)'}
              </h1>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`h-1.5 w-8 rounded ${
                    s <= step ? 'bg-[#FF6B00]' : 'bg-[#E2E8F0]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-6">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="onb-name"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Full Name
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onb-phone"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Mobile Number{' '}
                    <span className="font-normal normal-case text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <div className="flex overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                    <span className="inline-flex items-center border-r border-[#E2E8F0] bg-slate-100 px-3 text-sm font-semibold text-slate-600">
                      +91
                    </span>
                    <input
                      id="onb-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) =>
                        setPhone(normalizeIndianPhone(e.target.value))
                      }
                      placeholder="9876543210"
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[#0E1324] focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Lock className="h-3 w-3 shrink-0 text-slate-400" />
                    <span>
                      Private — used only for important updates &amp; account support.
                    </span>
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Choose Avatar &amp; Profile Banner
                  </p>
                  <div className="space-y-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {AVATAR_PRESETS.map((preset) => {
                        const active = avatarUrl === preset.path;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => setAvatarUrl(preset.path)}
                            title={preset.label}
                            className={`relative rounded-full p-0.5 transition ${
                              active
                                ? 'ring-2 ring-[#FF6B00] ring-offset-2'
                                : 'ring-1 ring-slate-200 hover:ring-[#FF6B00]/60'
                            }`}
                          >
                            <UserAvatar src={preset.path} name={preset.label} size={42} />
                            {active && (
                              <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF6B00] text-white">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {BANNER_PRESETS.map((preset) => {
                        const active = bannerPreset === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => setBannerPreset(preset.key)}
                            title={preset.label}
                            className={`relative h-9 overflow-hidden rounded border transition ${
                              active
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
                            {active && (
                              <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FF6B00] text-white">
                                <Check className="h-2 w-2" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Preferred Test Language
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'en', title: 'English', sub: 'Switch to Hindi anytime' },
                      { value: 'hi', title: 'हिन्दी (Hindi)', sub: 'Switch to English anytime' },
                    ].map((lang) => {
                      const active = preferredLanguage === lang.value;
                      return (
                        <button
                          key={lang.value}
                          type="button"
                          onClick={() => setPreferredLanguage(lang.value)}
                          className={`rounded-md border px-4 py-3 text-left transition ${
                            active
                              ? 'border-[#FF6B00] bg-[#FFF7ED]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#0E1324]/30'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#0E1324]">
                            {lang.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {lang.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3">
                {TRACK_OPTIONS.map((opt) => {
                  const Icon = opt.Icon;
                  const active = targetTrack === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTargetTrack(opt.key)}
                      className={`flex items-start justify-between gap-4 rounded-lg border p-4 text-left transition ${
                        active
                          ? 'border-[#FF6B00] bg-[#FFF7ED]'
                          : 'border-[#E2E8F0] bg-white hover:border-[#0E1324]/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                            active
                              ? 'border-[#FF6B00]/30 bg-white text-[#FF6B00]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                          }`}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-[#0E1324]">
                            {opt.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {opt.desc}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          active
                            ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                {needsCompetitive && (
                  <div>
                    <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                      Competitive Exam Categories (select one or more)
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {COMPETITIVE_CATEGORIES.map((cat) => {
                        const selected = targetCategories.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => toggleCategory(cat.slug)}
                            className={`flex items-start justify-between gap-2 rounded-md border p-3 text-left transition ${
                              selected
                                ? 'border-[#FF6B00] bg-[#FFF7ED]'
                                : 'border-[#E2E8F0] bg-white hover:border-[#0E1324]/30'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0E1324]">
                                {cat.label}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                {cat.hint}
                              </p>
                            </div>
                            <span
                              className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                                selected
                                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                                  : 'border-[#CBD5E1] bg-white'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {needsUniversity && (
                  <div className="space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                        University Course (NEP-2020)
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                        {UNIVERSITY_COURSES.map((course) => {
                          const selected = targetCourse === course.slug;
                          return (
                            <button
                              key={course.slug}
                              type="button"
                              onClick={() => setTargetCourse(course.slug)}
                              className={`rounded-md border px-3 py-2.5 text-center text-sm font-bold transition ${
                                selected
                                  ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                                  : 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#0E1324]/30'
                              }`}
                            >
                              {course.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="onb-semester"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Current Semester
                      </label>
                      <select
                        id="onb-semester"
                        value={targetSemester}
                        onChange={(e) => setTargetSemester(Number(e.target.value))}
                        className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none sm:max-w-xs"
                      >
                        {SEMESTERS.map((sem) => (
                          <option key={sem} value={sem}>
                            Semester {sem}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            {step > 1 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setErrorMsg('');
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0E1324] transition hover:bg-[#F8FAFC]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#E65C00]"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleFinish(false)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#E65C00] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Finish &amp; Go to Dashboard →</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
