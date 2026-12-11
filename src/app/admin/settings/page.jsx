import { redirect } from 'next/navigation';
import { getCachedUserProfile } from '@/lib/supabase/server';
import { getSiteSettings } from '@/lib/siteSettings';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminSettingsClient from '@/components/AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [{ user, role }, settings] = await Promise.all([
    getCachedUserProfile(),
    getSiteSettings(),
  ]);

  if (!user) {
    redirect('/login?next=/admin/settings');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  return <AdminSettingsClient initialSettings={settings} />;
}
