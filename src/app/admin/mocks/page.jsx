import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminTestsClient from '@/components/AdminTestsClient';

export const dynamic = 'force-dynamic';

export default async function AdminMocksPage() {
  const [{ role }, supabase] = await Promise.all([
    getCachedUserProfile(),
    createClient(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examRes, batchRes, testRes] = await Promise.all([
    db
      .from('exams')
      .select('id, category_id, name, slug, is_active')
      .order('name', { ascending: true }),
    db
      .from('batches')
      .select('id, title, plan_type')
      .order('title', { ascending: true }),
    db
      .from('mock_tests')
      .select('*, exams(name)')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminTestsClient
      initialExams={examRes.data ?? []}
      initialBatches={batchRes.data ?? []}
      initialTests={testRes.data ?? []}
      isAdmin={isAdminOrOwner(role)}
    />
  );
}
