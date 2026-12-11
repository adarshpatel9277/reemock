import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminTestimonialsClient from '@/components/AdminTestimonialsClient';

export const dynamic = 'force-dynamic';

export default async function AdminTestimonialsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/testimonials');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: testimonials } = await db
    .from('testimonials')
    .select(
      'id, student_name, exam_cleared, rank_or_score, message, is_featured, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          Toppers Wall &amp; Testimonials
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Add verified aspirant stories, toggle featured homepage display, or
          remove entries.
        </p>
      </div>
      <AdminTestimonialsClient initialTestimonials={testimonials ?? []} />
    </div>
  );
}
