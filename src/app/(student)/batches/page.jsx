import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { createPublicClient } from '@/lib/supabase/public';
import { getActiveEnrollments } from '@/lib/access';
import { getUserAccessState } from '@/lib/server-access';
import { getSiteSettings } from '@/lib/siteSettings';
import { withTimeout } from '@/lib/async';
import BatchesStoreClient from '@/components/BatchesStoreClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Passes & Plans',
  description:
    'Affordable 30-day passes for competitive exam categories and NEP-2020 university courses on ReeMock.',
};

export default async function BatchesPage({ searchParams }) {
  const [supabase, { user, profile }, settings, resolvedSearch] = await Promise.all([
    createClient(),
    getCachedUserProfile(),
    getSiteSettings(),
    searchParams,
  ]);
  const initialPlanKey = String(resolvedSearch?.plan || '').trim() || null;

  const dbForUserReads = hasServiceRoleKey() ? createAdminClient() : supabase;
  const dbForPublic = hasServiceRoleKey()
    ? createAdminClient()
    : createPublicClient() || supabase;
  const nowIso = new Date().toISOString();

  const [
    passPlansResult,
    userPassesResult,
    enrollmentsResult,
    paymentsResult,
    upiResult,
    accessStateResult,
  ] = await Promise.allSettled([
    withTimeout(
      dbForPublic
        .from('pass_plans')
        .select(
          'id, pass_key, pass_group, title, description, target_slug, price_inr, validity_days, sort_order, is_active'
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      8000,
      { data: [], error: null }
    ),
    user
      ? withTimeout(
          dbForUserReads
            .from('user_passes')
            .select('pass_key, starts_at, expires_at, source')
            .eq('user_id', user.id)
            .gt('expires_at', nowIso),
          8000,
          { data: [], error: null }
        )
      : Promise.resolve({ data: [] }),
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
    user
      ? withTimeout(
          dbForUserReads
            .from('upi_payment_requests')
            .select(
              'id, batch_id, pass_key, plan_name, amount_inr, validity_days, utr_number, status, admin_note, created_at, reviewed_at'
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20),
          8000,
          { data: [], error: null }
        )
      : Promise.resolve({ data: [] }),
    user ? getUserAccessState(supabase, user) : Promise.resolve(null),
  ]);

  const passPlans =
    passPlansResult.status === 'fulfilled' && !passPlansResult.value?.error
      ? passPlansResult.value?.data ?? []
      : [];
  const activeUserPasses =
    userPassesResult.status === 'fulfilled' && !userPassesResult.value?.error
      ? userPassesResult.value?.data ?? []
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
  const upiRequestsData =
    upiResult.status === 'fulfilled' && !upiResult.value?.error
      ? upiResult.value?.data ?? []
      : [];

  const initialAccessState =
    accessStateResult.status === 'fulfilled' ? accessStateResult.value : null;
  const legacyAllAccessEnrollment =
    activeEnrollments.find((e) => e.batches?.plan_type === 'all_access_pass') ||
    null;
  const hasAllAccess = Boolean(legacyAllAccessEnrollment);
  const showTrialBanner = Boolean(
    settings.feature_flags?.free_trial_enabled !== false &&
      initialAccessState?.authenticated &&
      !initialAccessState.isAdmin &&
      !initialAccessState.hasLegacyAllAccess &&
      initialAccessState.isTrialActive === true &&
      !initialAccessState.trialExpired &&
      !initialAccessState.trialBannerDismissed
  );

  return (
    <BatchesStoreClient
      passPlans={passPlans}
      activeUserPasses={activeUserPasses}
      hasAllAccess={hasAllAccess}
      legacyAllAccessTitle={
        legacyAllAccessEnrollment?.batches?.title || 'All-Access Pass'
      }
      legacyAllAccessExpiresAt={legacyAllAccessEnrollment?.expires_at || null}
      showTrialBanner={showTrialBanner}
      initialAccessState={initialAccessState}
      initialPlanKey={initialPlanKey}
      paidPayments={paymentsData}
      initialUpiRequests={upiRequestsData}
      upiId={String(process.env.NEXT_PUBLIC_UPI_ID || '').trim()}
      upiPayeeName={
        String(process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock').trim() ||
        'ReeMock'
      }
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
