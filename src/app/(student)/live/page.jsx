import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import LiveTestsClient from '@/components/LiveTestsClient';

export const dynamic = 'force-dynamic';

export default async function LiveTestsPage() {
  const supabase = await createClient();
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;

  let { data: tests, error } = await supabase
    .from('mock_tests')
    .select(
      'id, title, duration_minutes, is_free, is_live, live_starts_at, live_ends_at, exams(name, slug)'
    )
    .eq('is_published', true)
    .eq('is_live', true)
    .order('live_starts_at', { ascending: true });

  if (error && fallback) {
    const retry = await fallback
      .from('mock_tests')
      .select(
        'id, title, duration_minutes, is_free, is_live, live_starts_at, live_ends_at, exams(name, slug)'
      )
      .eq('is_published', true)
      .eq('is_live', true)
      .order('live_starts_at', { ascending: true });
    tests = retry.data ?? [];
  }

  const rawTests = tests ?? [];
  const countClient = fallback ?? supabase;
  const counts = await Promise.all(
    rawTests.map((t) =>
      countClient
        .from('questions')
        .select('*', { count: 'exact', head: true })
        .eq('test_id', t.id)
    )
  );

  const enriched = rawTests.map((t, idx) => ({
    id: t.id,
    title: t.title,
    duration_minutes: t.duration_minutes,
    is_free: t.is_free,
    is_live: t.is_live,
    live_starts_at: t.live_starts_at,
    live_ends_at: t.live_ends_at,
    examName: t.exams?.name ?? '',
    questionCount: counts[idx]?.count ?? 0,
  }));

  return <LiveTestsClient liveTests={enriched} />;
}
