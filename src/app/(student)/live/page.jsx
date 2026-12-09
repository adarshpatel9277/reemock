import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/siteSettings';
import LiveTestsClient from '@/components/LiveTestsClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';

export const dynamic = 'force-dynamic';

const LIVE_SELECT =
  'id, title, duration_minutes, is_free, is_live, live_starts_at, live_ends_at, exams(name, slug)';

export default async function LiveTestsPage() {
  const settings = await getSiteSettings();
  if (settings.feature_flags?.live_mocks_enabled === false) {
    return <FeatureDisabledNotice title="Live Mock Tests" />;
  }

  const supabase = await createClient();
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;

  let { data: tests, error } = await supabase
    .from('mock_tests')
    .select(`${LIVE_SELECT}, questions(count)`)
    .eq('is_published', true)
    .eq('is_live', true)
    .order('live_starts_at', { ascending: true });

  if (error && fallback) {
    const retry = await fallback
      .from('mock_tests')
      .select(`${LIVE_SELECT}, questions(count)`)
      .eq('is_published', true)
      .eq('is_live', true)
      .order('live_starts_at', { ascending: true });
    tests = retry.data ?? [];
    error = retry.error ?? null;
  }

  let rawTests = tests ?? [];
  if (error) {
    const countClient = fallback ?? supabase;
    const plainRes = await countClient
      .from('mock_tests')
      .select(LIVE_SELECT)
      .eq('is_published', true)
      .eq('is_live', true)
      .order('live_starts_at', { ascending: true });
    rawTests = plainRes.data ?? [];

    const counts = await Promise.all(
      rawTests.map((t) =>
        countClient
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('test_id', t.id)
      )
    );
    rawTests = rawTests.map((t, i) => ({
      ...t,
      questions: [{ count: counts[i]?.count ?? 0 }],
    }));
  }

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
