const BASE_URL = 'https://www.reemock.site';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/admin/',
        '/api',
        '/api/',
        '/profile',
        '/onboarding',
        '/result',
      ],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
