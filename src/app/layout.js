import Link from 'next/link';
import { Inter, Noto_Sans_Devanagari, Geist_Mono } from 'next/font/google';
import { Megaphone } from 'lucide-react';
import TopNavProgress from '@/components/TopNavProgress';
import FullscreenGuard from '@/components/FullscreenGuard';
import PwaInstallPrompt from '@/components/PwaInstallPrompt';
import MobileBottomNav from '@/components/MobileBottomNav';
import SiteSettingsProvider from '@/components/SiteSettingsContext';
import AccessProvider from '@/components/AccessProvider';
import { getSiteSettings } from '@/lib/siteSettings';
import { getActivePassPlans } from '@/lib/server-access';
import { getCachedUserProfile } from '@/lib/supabase/server';
import { isAdminOrOwner } from '@/lib/rbac';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const devanagari = Noto_Sans_Devanagari({
  variable: '--font-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const settings = await getSiteSettings();
  const siteName = settings.site_name || 'ReeMock';
  const description =
    'Bilingual (English + Hindi) Indian competitive exam mock tests, real CBT exam interface, PYQ library, and detailed accuracy analysis.';
  return {
    metadataBase: new URL('https://www.reemock.site'),
    alternates: {
      canonical: '/',
    },
    title: {
      default: `${siteName} — Mock Tests for Competitive & University Exams`,
      template: `%s | ${siteName}`,
    },
    description,
    openGraph: {
      siteName: 'ReeMock',
      url: 'https://www.reemock.site',
      type: 'website',
      title: `${siteName} — Mock Tests for Competitive & University Exams`,
      description,
    },
    manifest: '/manifest.json',
    icons: {
      icon: '/icon.png',
      shortcut: '/icon.png',
      apple: '/apple-icon.png',
    },
    verification: {
      google: 'zYp8w2CPLGq_DLvCeCnEFIWvdQ4N9OnwPBQqdYJauaM',
    },
  };
}

export async function generateViewport() {
  const settings = await getSiteSettings();
  return {
    themeColor: settings.brand_accent || '#FF6B00',
  };
}

export default async function RootLayout({ children }) {
  const [settings, passPlans] = await Promise.all([
    getSiteSettings(),
    getActivePassPlans(),
  ]);
  const upiId = process.env.NEXT_PUBLIC_UPI_ID || '';
  const upiPayeeName = process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock';
  const { user, role } = await getCachedUserProfile();
  const isAdmin = settings.feature_flags?.maintenance_mode
    ? isAdminOrOwner(role)
    : false;

  const themeVars = {
    '--brand-primary': settings.brand_primary,
    '--brand-accent': settings.brand_accent,
    '--brand-tint': settings.brand_tint,
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ReeMock',
    alternateName: ['ReeMock Site', 'reemock.site'],
    url: 'https://www.reemock.site',
  };

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ReeMock',
    url: 'https://www.reemock.site',
    logo: 'https://www.reemock.site/icon.png',
  };

  return (
    <html
      lang="en"
      style={themeVars}
      className={`${inter.variable} ${devanagari.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-full overflow-x-clip bg-white font-sans text-[#0E1324] antialiased">
        <TopNavProgress />
        <FullscreenGuard />
        {settings.announcement_enabled && settings.announcement_text && (
          <div
            style={{ backgroundColor: settings.brand_primary }}
            className="no-print px-4 py-2 text-center text-xs font-medium text-white"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2">
              <Megaphone
                style={{ color: settings.brand_accent }}
                className="h-3.5 w-3.5 shrink-0"
              />
              <span>{settings.announcement_text}</span>
              {settings.announcement_link && (
                <Link
                  href={settings.announcement_link}
                  style={{ color: settings.brand_accent }}
                  className="font-bold underline underline-offset-2 hover:opacity-90"
                >
                  Check Now →
                </Link>
              )}
            </div>
          </div>
        )}
        <SiteSettingsProvider settings={settings} isAdmin={isAdmin}>
          <AccessProvider
            passPlans={passPlans}
            upiId={upiId}
            upiPayeeName={upiPayeeName}
          >
            {children}
            <MobileBottomNav isLoggedIn={Boolean(user)} />
          </AccessProvider>
        </SiteSettingsProvider>
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
