import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminCouponsClient from '@/components/AdminCouponsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/coupons');
  }
  if (role !== 'admin') {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: coupons } = await db
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });

  return <AdminCouponsClient initialCoupons={coupons ?? []} />;
}
