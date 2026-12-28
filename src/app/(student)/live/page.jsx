import { getLiveTests, getSiteSettings } from '@/lib/cachedData';
import LiveTestsClient from '@/components/LiveTestsClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';

export const revalidate = 600;

export default async function LiveTestsPage() {
  const settings = await getSiteSettings();
  if (settings.feature_flags?.live_mocks_enabled === false) {
    return <FeatureDisabledNotice title="Live Mock Tests" />;
  }

  const rawTests = await getLiveTests();

  const enriched = rawTests.map((t) => ({
    id: t.id,
    title: t.title,
    duration_minutes: t.duration_minutes,
    is_free: t.is_free,
    is_live: t.is_live,
    live_starts_at: t.live_starts_at,
    live_ends_at: t.live_ends_at,
    examName: t.exams?.name ?? '',
    questionCount: Array.isArray(t.questions)
      ? Number(t.questions[0]?.count ?? 0)
      : 0,
  }));

  return <LiveTestsClient liveTests={enriched} />;
}
