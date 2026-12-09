import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/siteSettings';
import ReferClient from '@/components/ReferClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';

export const dynamic = 'force-dynamic';

export default async function ReferPage() {
  const settings = await getSiteSettings();
  if (settings.feature_flags?.referral_enabled === false) {
    return <FeatureDisabledNotice title="Refer & Earn" />;
  }

  const [supabase, { user, profile }] = await Promise.all([
    createClient(),
    getCachedUserProfile(),
  ]);

  if (!user) {
    redirect('/login?next=/refer');
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  let referralCode = profile?.referral_code || null;
  if (!referralCode) {
    referralCode = `RM${user.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
    await db
      .from('profiles')
      .upsert({ id: user.id, referral_code: referralCode });
  }

  const { data: referralRows } = await db
    .from('referrals')
    .select('id, referred_user_id, reward_days, status, created_at')
    .eq('referrer_id', user.id)
    .order('created_at', { ascending: false });

  const rawReferrals = referralRows ?? [];
  const friendIds = rawReferrals.map((r) => r.referred_user_id).filter(Boolean);
  const nameById = {};

  if (friendIds.length > 0) {
    const { data: friendProfiles } = await db
      .from('profiles')
      .select('id, full_name')
      .in('id', friendIds);
    (friendProfiles ?? []).forEach((fp) => {
      nameById[fp.id] = fp.full_name || 'Aspirant';
    });
  }

  const referrals = rawReferrals.map((r) => ({
    id: r.id,
    reward_days: r.reward_days ?? 7,
    status: r.status ?? 'rewarded',
    created_at: r.created_at,
    referredName: nameById[r.referred_user_id] || 'Aspirant',
  }));

  const totalRewardDays = referrals.reduce(
    (sum, r) => sum + Number(r.reward_days || 0),
    0
  );

  return (
    <ReferClient
      referralCode={referralCode}
      referredBy={profile?.referred_by ?? null}
      referrals={referrals}
      totalRewardDays={totalRewardDays}
    />
  );
}
