import { getCachedSitemapData } from '@/lib/cachedData';

const BASE_URL = 'https://www.reemock.site';

export const revalidate = 86400;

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
    const { categories, exams, courses } = await getCachedSitemapData();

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
        url: e.categorySlug
          ? `${BASE_URL}/exams/${e.categorySlug}/${e.slug}`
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
