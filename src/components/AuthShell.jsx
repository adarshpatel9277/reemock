'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Flame, Home, Send } from 'lucide-react';
import { setSiteLang, useSiteLang } from '@/components/SiteLangProvider';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import AuthScholarGraphic from '@/components/graphics/AuthScholarGraphic';

export default function AuthShell({ children }) {
  const router = useRouter();
  const lang = useSiteLang();
  const settings = useSiteSettings();
  const isHi = lang === 'hi';

  const siteName = settings.site_name || 'ReeMock';
  const logoUrl = settings.logo_url || '/logo.png';
  const tagline = settings.tagline || 'Zero Noise. Pure Practice.';
  const footerText = settings.footer_text || 'Practice. Prepare. Perform.';
  const socials = settings.social_links || {};

  function handleGoBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  }

  return (
    <div
      style={{
        backgroundImage: `linear-gradient(135deg, ${settings.brand_tint || '#F3F8FF'} 0%, #FFFFFF 55%, #EEF5FF 100%)`,
      }}
      className="flex min-h-screen flex-col text-[#0E1324]"
    >
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="inline-flex select-none items-center gap-2">
            <img
              src={logoUrl}
              alt={siteName}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              style={{ WebkitUserDrag: 'none' }}
              className="pointer-events-none h-8 w-auto select-none object-contain"
            />
            <span className="text-xl font-extrabold tracking-tight text-[#0E1324]">
              {siteName}
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => setSiteLang('en')}
                className={`rounded-full px-2.5 py-1 transition ${
                  lang === 'en'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setSiteLang('hi')}
                className={`rounded-full px-2.5 py-1 transition ${
                  lang === 'hi'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                हिंदी
              </button>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isHi ? 'होम' : 'Home'}</span>
            </Link>

            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-slate-300 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isHi ? 'वापस' : 'Go Back'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Left Side: Branding + Pure-Code Protected 3D Mock Illustration */}
          <div className="flex flex-col items-start">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3.5 py-1 text-xs font-semibold text-[#FF6B00]">
              <Flame className="h-3.5 w-3.5 fill-[#FF6B00] text-[#FF6B00]" />
              <span>
                {isHi ? 'शोर शराबा नहीं। सिर्फ सटीक अभ्यास।' : tagline}
              </span>
            </span>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
              {isHi ? 'स्वागत है — ' : 'Welcome to '}
              {siteName === 'ReeMock' ? (
                <>
                  <span className="text-[#0E1324]">Ree</span>
                  <span className="text-[#FF6B00]">Mock</span>
                </>
              ) : (
                <span className="text-[#FF6B00]">{siteName}</span>
              )}
            </h1>

            <p className="mt-2 text-base font-medium text-slate-600">
              {isHi
                ? 'आपकी परीक्षा। आपकी तैयारी।'
                : 'Your Exam. Your Preparation.'}
            </p>

            <ul className="mt-5 space-y-2.5 text-sm font-medium text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B00]" />
                <span>
                  {isHi
                    ? 'असली परीक्षा पैटर्न के साथ अभ्यास करें'
                    : 'Practice with Real Exam Pattern'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B00]" />
                <span>
                  {isHi
                    ? 'अपने प्रदर्शन का सटीक विश्लेषण करें'
                    : 'Track Your Performance'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B00]" />
                <span>
                  {isHi
                    ? 'अपनी परीक्षा में सबसे आगे निकलें'
                    : 'Get Ahead in Your Exams'}
                </span>
              </li>
            </ul>

            <div className="mt-6 self-center lg:self-start">
              <AuthScholarGraphic />
            </div>
          </div>

          {/* Right Side: Clean White Auth Card */}
          <div className="w-full rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-blue-900/5 sm:p-8">
            {children}
          </div>
        </div>
      </main>

      {/* Slim Clean Footer */}
      <footer className="border-t border-slate-100 bg-white/80 py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <img
              src={logoUrl}
              alt={siteName}
              draggable={false}
              style={{ WebkitUserDrag: 'none' }}
              className="pointer-events-none h-6 w-auto select-none object-contain"
            />
            <span className="font-bold text-[#0E1324]">{siteName}</span>
            <span className="text-slate-300">|</span>
            <span>{footerText}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <div className="flex items-center gap-2 text-slate-400">
              <a
                href={socials.youtube || '/mocks'}
                target={socials.youtube ? '_blank' : undefined}
                rel={socials.youtube ? 'noreferrer' : undefined}
                aria-label={`${siteName} YouTube`}
                className="transition hover:text-[#0E1324]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                </svg>
              </a>
              <a
                href={socials.telegram || '/live'}
                target={socials.telegram ? '_blank' : undefined}
                rel={socials.telegram ? 'noreferrer' : undefined}
                aria-label={`${siteName} Telegram`}
                className="transition hover:text-[#0E1324]"
              >
                <Send className="h-3.5 w-3.5" />
              </a>
              <a
                href={socials.github || 'https://github.com/adarshpatel9277/reemock'}
                target="_blank"
                rel="noreferrer"
                aria-label={`${siteName} GitHub`}
                className="transition hover:text-[#0E1324]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" />
                </svg>
              </a>
            </div>

            <nav className="flex items-center gap-2.5 text-slate-600">
              <Link href="/about" className="hover:text-[#0E1324]">
                About
              </Link>
              <span className="text-slate-300">·</span>
              <Link href="/privacy" className="hover:text-[#0E1324]">
                Privacy
              </Link>
              <span className="text-slate-300">·</span>
              <Link href="/contact" className="hover:text-[#0E1324]">
                Contact
              </Link>
            </nav>

            <span className="text-slate-400">
              © {new Date().getFullYear()} {siteName}. All rights reserved.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
