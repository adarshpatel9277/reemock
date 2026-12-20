import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const BASE_URL = 'https://www.reemock.site';

export default async function sitemap() {
  const staticRoutes = [
    '',
    '/exams',
    '/university',
    '/mocks',
    '/tests/sectional',
    '/tests/topic-wise',
    '/pyq',
    '/current-affairs',
    '/battle',
    '/batches',
    '/leaderboard',
    '/about',
    '/privacy',
    '/terms',
    '/refund',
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
    const [{ data: categories }, { data: exams }, { data: courses }] =
      await Promise.all([
        db.from('exam_categories').select('slug'),
        db
          .from('exams')
          .select('slug, exam_categories(slug)')
          .eq('is_active', true),
        db
          .from('university_courses')
          .select('slug')
          .eq('is_active', true),
      ]);

    const categoryRoutes = (categories ?? [])
      .filter((c) => Boolean(c.slug))
      .map((c) => ({
        url: `${BASE_URL}/exams/${c.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      }));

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

    const courseRoutes = (courses ?? [])
      .filter((c) => Boolean(c.slug))
      .map((c) => ({
        url: `${BASE_URL}/university/${c.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.85,
      }));

    const uniqueByUrl = new Map();
    for (const entry of [
      ...staticRoutes,
      ...categoryRoutes,
      ...examRoutes,
      ...courseRoutes,
    ]) {
      if (!uniqueByUrl.has(entry.url)) uniqueByUrl.set(entry.url, entry);
    }

    return Array.from(uniqueByUrl.values());
  } catch {
    return staticRoutes;
  }
}
