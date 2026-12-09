import { createClient, getCachedUser } from '@/lib/supabase/server';
import { getActiveEnrollments } from '@/lib/access';
import BatchesStoreClient from '@/components/BatchesStoreClient';

export const dynamic = 'force-dynamic';

export default async function BatchesPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  const [batchesRes, activeEnrollments] = await Promise.all([
    supabase
      .from('batches')
      .select(
        'id, exam_id, title, slug, plan_type, description, price_inr, validity_days, exams(name)'
      )
      .eq('is_published', true)
      .order('plan_type', { ascending: false })
      .order('price_inr', { ascending: true }),
    getActiveEnrollments(supabase, user?.id),
  ]);

  const activeBatchIds = activeEnrollments.map((e) => e.batch_id);
  const hasAllAccess = activeEnrollments.some(
    (e) => e.batches?.plan_type === 'all_access_pass'
  );

  return (
    <BatchesStoreClient
      batches={batchesRes.data ?? []}
      activeBatchIds={activeBatchIds}
      hasAllAccess={hasAllAccess}
      user={
        user
          ? {
              id: user.id,
              email: user.email,
              fullName: user.user_metadata?.full_name ?? '',
            }
          : null
      }
    />
  );
}
