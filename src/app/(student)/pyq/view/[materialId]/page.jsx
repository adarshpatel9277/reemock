import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Crown, Lock } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { canAccessContent } from '@/lib/access';
import ProtectedPdfViewer from '@/components/ProtectedPdfViewer';

export const dynamic = 'force-dynamic';

export default async function ProtectedPdfViewPage({ params }) {
  const [{ materialId }, supabase, { user, profile }] = await Promise.all([
    params,
    createClient(),
    getCachedUserProfile(),
  ]);

  if (!user) {
    redirect(`/sign-in?next=/pyq/view/${materialId}`);
  }

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  let { data: material, error } = await supabase
    .from('pyq_materials')
    .select(
      'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, exams(name)'
    )
    .eq('id', materialId)
    .maybeSingle();

  if (error && fallback) {
    const retry = await fallback
      .from('pyq_materials')
      .select(
        'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, exams(name)'
      )
      .eq('id', materialId)
      .maybeSingle();
    material = retry.data ?? null;
  }

  if (!material) {
    notFound();
  }

  const allowed = await canAccessContent(supabase, user.id, {
    is_free: material.is_free,
    batch_id: material.batch_id,
  });

  if (!allowed) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-amber-500/40 bg-slate-900 p-8 text-center shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">
          Premium Material Locked
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          <strong>{material.title}</strong> requires an active Paid Batch or the
          All-Access Pass.
        </p>
        <div className="mt-6 flex w-full flex-col gap-3">
          <Link
            href="/batches"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Crown className="h-4 w-4 text-amber-300" />
            <span>Unlock via Batches &amp; Pass</span>
          </Link>
          <Link
            href="/pyq"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to PYQ Library</span>
          </Link>
        </div>
      </div>
    );
  }

  const userDisplayName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split('@')[0] ||
    'Student';

  return (
    <ProtectedPdfViewer
      material={material}
      userDisplayName={userDisplayName}
      userEmail={user.email || ''}
    />
  );
}
