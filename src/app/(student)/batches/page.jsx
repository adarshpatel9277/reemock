import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { getActiveEnrollments } from '@/lib/access';
import { getSiteSettings } from '@/lib/siteSettings';
import { withTimeout } from '@/lib/async';
import BatchesStoreClient from '@/components/BatchesStoreClient';

export const dynamic = 'force-dynamic';

export default async function BatchesPage() {
  const [supabase, { user, profile }, settings] = await Promise.all([
    createClient(),
    getCachedUserProfile(),
    getSiteSettings(),
  ]);

  const [batchesResult, enrollmentsResult, paymentsResult] =
    await Promise.allSettled([
      withTimeout(
        supabase
          .from('batches')
          .select(
            'id, exam_id, title, slug, plan_type, description, price_inr, validity_days, exams(name)'
          )
          .eq('is_published', true)
          .order('plan_type', { ascending: false })
          .order('price_inr', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      getActiveEnrollments(supabase, user?.id),
      user
        ? withTimeout(
            supabase
              .from('payments')
              .select(
                'id, batch_id, razorpay_payment_id, amount_inr, status, created_at, batches(title)'
              )
              .eq('user_id', user.id)
              .eq('status', 'paid')
              .order('created_at', { ascending: false })
              .limit(15),
            8000,
            { data: [], error: null }
          )
        : Promise.resolve({ data: [] }),
    ]);

  const batchesData =
    batchesResult.status === 'fulfilled'
      ? batchesResult.value?.data ?? []
      : [];
  const activeEnrollments =
    enrollmentsResult.status === 'fulfilled' &&
    Array.isArray(enrollmentsResult.value)
      ? enrollmentsResult.value
      : [];
  const paymentsData =
    paymentsResult.status === 'fulfilled'
      ? paymentsResult.value?.data ?? []
      : [];

  const hasAllAccess = activeEnrollments.some(
    (e) => e.batches?.plan_type === 'all_access_pass'
  );
  const activeBatchIds = activeEnrollments.map((e) => e.batch_id);
  const showTrialBanner = Boolean(
    settings.feature_flags?.free_trial_enabled !== false &&
      user &&
      profile?.trial_used !== true &&
      !hasAllAccess
  );

  return (
    <BatchesStoreClient
      batches={batchesData}
      activeBatchIds={activeBatchIds}
      hasAllAccess={hasAllAccess}
      showTrialBanner={showTrialBanner}
      paidPayments={paymentsData}
      user={
        user
          ? {
              id: user.id,
              email: user.email,
              fullName:
                profile?.full_name || user.user_metadata?.full_name || '',
            }
          : null
      }
    />
  );
}
