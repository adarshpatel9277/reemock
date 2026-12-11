import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { withTimeout } from '@/lib/async';
import CurrentAffairsClient from '@/components/CurrentAffairsClient';

export const dynamic = 'force-dynamic';

export default async function CurrentAffairsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const result = await withTimeout(
    db
      .from('current_affairs')
      .select('*')
      .eq('is_published', true)
      .order('published_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
    8000,
    { data: [], error: null }
  );

  const items = !result?.error && Array.isArray(result?.data) ? result.data : [];

  return <CurrentAffairsClient items={items} />;
}
