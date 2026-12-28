const BASE_URL = 'https://www.reemock.site';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api',
        '/api/',
        '/dashboard',
        '/dashboard/',
        '/profile',
        '/profile/',
        '/attempt',
        '/attempt/',
        '/result',
        '/result/',
        '/admin',
        '/admin/',
        '/onboarding',
        '/onboarding/',
      ],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
