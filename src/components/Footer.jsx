'use client';

import Link from 'next/link';
import { Send } from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function Footer() {
  const settings = useSiteSettings();
  const socials = settings.social_links || {};
  const siteName = settings.site_name || 'ReeMock';
  const footerText = settings.footer_text || 'Practice. Prepare. Perform.';

  return (
    <footer className="no-print border-t border-slate-200 bg-white py-6 text-sm text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
          <ReeMockLogo href="/" size="sm" />
          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
          <span className="text-xs font-medium text-slate-500">
            {footerText}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5">
          <div className="flex items-center gap-2 text-slate-500">
            <a
              href={socials.youtube || '/mocks'}
              target={socials.youtube ? '_blank' : undefined}
              rel={socials.youtube ? 'noreferrer' : undefined}
              aria-label={`${siteName} YouTube`}
              className="rounded-lg p-1.5 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
              </svg>
            </a>
            <a
              href={socials.telegram || '/live'}
              target={socials.telegram ? '_blank' : undefined}
              rel={socials.telegram ? 'noreferrer' : undefined}
              aria-label={`${siteName} Telegram`}
              className="rounded-lg p-1.5 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
            >
              <Send className="h-4 w-4" />
            </a>
            {socials.instagram && (
              <a
                href={socials.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label={`${siteName} Instagram`}
                className="rounded-lg p-1.5 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            )}
            <a
              href={socials.github || 'https://github.com/adarshpatel9277/reemock'}
              target="_blank"
              rel="noreferrer"
              aria-label={`${siteName} GitHub`}
              className="rounded-lg p-1.5 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" />
              </svg>
            </a>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-600">
            <Link href="/about" className="transition hover:text-[#0E1324]">
              About
            </Link>
            <Link href="/privacy" className="transition hover:text-[#0E1324]">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-[#0E1324]">
              Terms
            </Link>
            <Link
              href="/refund-policy"
              className="transition hover:text-[#0E1324]"
            >
              Refund Policy
            </Link>
            <Link href="/contact" className="transition hover:text-[#0E1324]">
              Contact
            </Link>
          </nav>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} {siteName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
