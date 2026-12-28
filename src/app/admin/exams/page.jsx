import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminExamsClient from '@/components/AdminExamsClient';

export const dynamic = 'force-dynamic';

export default async function AdminExamsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/exams');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes, subjRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select(
        'id, category_id, name, slug, description, is_active, official_source_url, stages_json, pattern_json, syllabus_json'
      )
      .order('name', { ascending: true }),
    db
      .from('exam_subjects')
      .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
      .order('sort_order', { ascending: true }),
  ]);

  return (
    <AdminExamsClient
      initialCategories={catRes.data ?? []}
      initialExams={examRes.data ?? []}
      initialSubjects={subjRes.data ?? []}
    />
  );
}
