'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Flame, Home, Send } from 'lucide-react';
import { setSiteLang, useSiteLang } from '@/components/SiteLangProvider';

function AuthIllustrationFallback() {
  return (
    <svg
      viewBox="0 0 320 260"
      className="h-auto w-full max-w-[300px]"
      fill="none"
      aria-hidden="true"
    >
      <rect x="70" y="34" width="176" height="202" rx="18" fill="#101827" />
      <rect x="86" y="54" width="144" height="166" rx="10" fill="#FFFFFF" />
      <rect x="122" y="24" width="72" height="22" rx="8" fill="#334155" />
      <rect x="104" y="80" width="22" height="22" rx="5" stroke="#101827" strokeWidth="2.5" />
      <path d="M108 91L114 97L124 85" stroke="#FF6B00" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="138" y="86" width="72" height="8" rx="4" fill="#CBD5E1" />
      <rect x="104" y="120" width="22" height="22" rx="5" stroke="#101827" strokeWidth="2.5" />
      <path d="M108 131L114 137L124 125" stroke="#FF6B00" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="138" y="126" width="72" height="8" rx="4" fill="#CBD5E1" />
      <circle cx="242" cy="186" r="40" fill="#101827" />
      <circle cx="242" cy="186" r="30" fill="#FFFFFF" />
      <path d="M242 168V186L255 194" stroke="#101827" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export default function AuthShell({ children }) {
  const router = useRouter();
  const lang = useSiteLang();
  const isHi = lang === 'hi';
  const [imgError, setImgError] = useState(false);

  function handleGoBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-[#F3F8FF] via-white to-[#EEF5FF] text-[#0E1324]">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="ReeMock"
              width={64}
              height={57}
              className="h-8 w-auto object-contain"
              priority
            />
            <span className="text-xl font-extrabold tracking-tight text-[#0E1324]">
              ReeMock
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-slate-200 bg-[#F5F7FA] p-0.5 text-xs font-semibold"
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
          {/* Left Side: Branding + Animated 3D Mock Illustration */}
          <div className="flex flex-col items-start">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3.5 py-1 text-xs font-semibold text-[#FF6B00]">
              <Flame className="h-3.5 w-3.5 fill-[#FF6B00] text-[#FF6B00]" />
              <span>
                {isHi
                  ? 'शोर शराबा नहीं। सिर्फ सटीक अभ्यास।'
                  : 'Zero Noise. Pure Practice.'}
              </span>
            </span>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
              {isHi ? 'स्वागत है — ' : 'Welcome to '}
              <span className="text-[#0E1324]">Ree</span>
              <span className="text-[#FF6B00]">Mock</span>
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

            {/* Animated 3D Mock Illustration + Sequential Opening Pills */}
            <div className="relative mt-7 w-full max-w-[330px] self-center lg:self-start">
              <div className="animate-auth-enter">
                <div className="animate-float-slow">
                  {imgError ? (
                    <AuthIllustrationFallback />
                  ) : (
                    <Image
                      src="/auth-illustration.png"
                      alt="ReeMock 3D mock exam checklist, graduation cap, books, and live timer"
                      width={720}
                      height={768}
                      priority
                      onError={() => setImgError(true)}
                      className="h-auto w-full object-contain mix-blend-multiply"
                    />
                  )}
                </div>
              </div>

              {/* 3 Opening Mock Test Micro-Animation Pills */}
              <div
                style={{ animationDelay: '0.2s' }}
                className="animate-pill-pop pointer-events-none absolute -right-4 top-3 hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/95 px-3 py-1 text-[11px] font-bold text-[#C2410C] shadow-sm sm:inline-flex"
              >
                <span>⏱ 14:32 Live Timer</span>
              </div>

              <div
                style={{ animationDelay: '0.5s' }}
                className="animate-pill-pop pointer-events-none absolute -left-5 top-1/2 hidden -translate-y-1/2 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-sm sm:inline-flex"
              >
                <span>✓ Q.14 Answered</span>
              </div>

              <div
                style={{ animationDelay: '0.8s' }}
                className="animate-pill-pop pointer-events-none absolute -bottom-1 right-2 hidden items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/95 px-3 py-1 text-[11px] font-bold text-blue-700 shadow-sm sm:inline-flex"
              >
                <span>EN / हिंदी Ready</span>
              </div>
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
            <Image
              src="/logo.png"
              alt="ReeMock"
              width={48}
              height={42}
              className="h-6 w-auto object-contain"
            />
            <span className="font-bold text-[#0E1324]">ReeMock</span>
            <span className="text-slate-300">|</span>
            <span>Practice. Prepare. Perform.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <div className="flex items-center gap-2 text-slate-400">
              <Link
                href="/mocks"
                aria-label="ReeMock Video Solutions"
                className="transition hover:text-[#0E1324]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                </svg>
              </Link>
              <Link
                href="/live"
                aria-label="ReeMock Live Tests"
                className="transition hover:text-[#0E1324]"
              >
                <Send className="h-3.5 w-3.5" />
              </Link>
              <a
                href="https://github.com/adarshpatel9277/reemock"
                target="_blank"
                rel="noreferrer"
                aria-label="ReeMock GitHub"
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
              © 2026 ReeMock. All rights reserved.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
