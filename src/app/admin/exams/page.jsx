import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminExamsClient from '@/components/AdminExamsClient';

export const dynamic = 'force-dynamic';

export default async function AdminExamsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/exams');
  }
  if (role !== 'admin') {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select('id, category_id, name, slug, description, is_active')
      .order('name', { ascending: true }),
  ]);

  return (
    <AdminExamsClient
      initialCategories={catRes.data ?? []}
      initialExams={examRes.data ?? []}
    />
  );
}
