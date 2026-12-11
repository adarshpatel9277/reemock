import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole } from '@/lib/rbac';
import AdminMockBuilderClient from '@/components/AdminMockBuilderClient';

export const dynamic = 'force-dynamic';

export default async function AdminMockBuilderPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/mocks/builder');
  if (!isStaffRole(role)) redirect('/dashboard');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, batchesRes, taxRes] = await Promise.all([
    db.from('exams').select('id, name, slug').order('name', { ascending: true }),
    db
      .from('batches')
      .select('id, title, plan_type')
      .order('title', { ascending: true }),
    db.from('questions').select('section_name, chapter_name').limit(2000),
  ]);

  const subjects = new Set();
  const topics = new Set();
  (taxRes.data ?? []).forEach((r) => {
    if (r.section_name) subjects.add(r.section_name);
    if (r.chapter_name) topics.add(r.chapter_name);
  });

  return (
    <AdminMockBuilderClient
      exams={examsRes.data ?? []}
      batches={batchesRes.data ?? []}
      subjects={Array.from(subjects).sort()}
      topics={Array.from(topics).sort()}
    />
  );
}
