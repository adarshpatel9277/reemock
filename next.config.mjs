const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com https://i.ytimg.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
  async redirects() {
    return [
      { source: '/ssc', destination: '/exams/ssc', permanent: false },
      { source: '/banking', destination: '/exams/banking', permanent: false },
      { source: '/ibps', destination: '/exams/banking', permanent: false },
      { source: '/railway', destination: '/exams/railways', permanent: false },
      { source: '/railways', destination: '/exams/railways', permanent: false },
      { source: '/upsc', destination: '/exams/upsc-state-psc', permanent: false },
      { source: '/police', destination: '/exams/police', permanent: false },
      { source: '/teaching', destination: '/exams/teaching', permanent: false },
      { source: '/defence', destination: '/exams/defence', permanent: false },
      { source: '/engineering-medical', destination: '/exams/engineering-medical', permanent: false },
      { source: '/exams/railway', destination: '/exams/railways', permanent: false },
      { source: '/exams/upsc', destination: '/exams/upsc-state-psc', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: CSP_DIRECTIVES,
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
