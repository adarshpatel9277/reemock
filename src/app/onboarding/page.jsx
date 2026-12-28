import { redirect } from 'next/navigation';
import { getCachedUserProfile } from '@/lib/supabase/server';
import {
  DEFAULT_AVATAR,
  DEFAULT_BANNER,
  resolveAvatarSrc,
  resolveBannerPreset,
} from '@/lib/avatarPresets';
import OnboardingWizard from '@/components/OnboardingWizard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Set Up Your Exam Goal | ReeMock',
  description:
    'Personalize your ReeMock dashboard with your target competitive exams or university course and semester.',
};

export default async function OnboardingPage() {
  const { user, profile } = await getCachedUserProfile();

  if (!user) {
    redirect('/login?next=/onboarding');
  }

  const prefillName = String(
    profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      ''
  ).trim();

  return (
    <OnboardingWizard
      initialProfile={{
        fullName: prefillName,
        avatarUrl: resolveAvatarSrc(profile?.avatar_url) || DEFAULT_AVATAR,
        bannerPreset:
          resolveBannerPreset(
            profile?.banner_preset || user.user_metadata?.banner_preset
          )?.key || DEFAULT_BANNER,
        phone: profile?.phone || '',
        preferredLanguage:
          profile?.preferred_language || profile?.preferred_lang || 'en',
        targetTrack: profile?.target_track || 'competitive',
        targetCategories: Array.isArray(profile?.target_categories)
          ? profile.target_categories
          : [],
        targetCourse: profile?.target_course || '',
        targetSemester: profile?.target_semester || 1,
      }}
    />
  );
}
