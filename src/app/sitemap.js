import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://reemock.vercel.app';

export default async function sitemap() {
  const staticRoutes = [
    '',
    '/exams',
    '/university',
    '/mocks',
    '/tests/sectional',
    '/tests/topic-wise',
    '/practice',
    '/pyq',
    '/current-affairs',
    '/batches',
    '/leaderboard',
    '/about',
    '/privacy',
    '/terms',
    '/refund-policy',
    '/contact',
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));

  try {
    const db = hasServiceRoleKey()
      ? createAdminClient()
      : await createClient();
    const { data: exams } = await db
      .from('exams')
      .select('slug, exam_categories(slug)')
      .eq('is_active', true);

    const examRoutes = (exams ?? [])
      .filter((e) => Boolean(e.slug))
      .map((e) => ({
        url: e.exam_categories?.slug
          ? `${BASE_URL}/exams/${e.exam_categories.slug}/${e.slug}`
          : `${BASE_URL}/exams/${e.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      }));

    return [...staticRoutes, ...examRoutes];
  } catch {
    return staticRoutes;
  }
}
