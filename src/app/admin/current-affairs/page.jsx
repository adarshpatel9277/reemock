import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole } from '@/lib/supabase/admin';
import AdminCurrentAffairsClient from '@/components/AdminCurrentAffairsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCurrentAffairsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/current-affairs');
  }
  if (!isStaffRole(role)) {
    redirect('/dashboard');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [caRes, mocksRes] = await Promise.allSettled([
    db
      .from('current_affairs')
      .select('*')
      .order('published_date', { ascending: false })
      .order('created_at', { ascending: false }),
    db
      .from('mock_tests')
      .select('id, title')
      .eq('is_published', true)
      .order('created_at', { ascending: false }),
  ]);

  const initialItems =
    caRes.status === 'fulfilled' && !caRes.value?.error
      ? caRes.value?.data ?? []
      : [];
  const loadError =
    caRes.status === 'fulfilled' ? caRes.value?.error?.message || '' : '';
  const mockTests =
    mocksRes.status === 'fulfilled' ? mocksRes.value?.data ?? [] : [];

  return (
    <AdminCurrentAffairsClient
      initialItems={initialItems}
      mockTests={mockTests}
      loadError={loadError}
    />
  );
}
