'use client';

import Link from 'next/link';
import ReeMockLogo from '@/components/ReeMockLogo';

export default function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-3 px-4 py-6 sm:px-6">
        <ReeMockLogo href="/" size="sm" />

        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[#475569]"
        >
          <Link href="/about" className="transition hover:text-[#0E1324]">
            About
          </Link>
          <Link href="/privacy" className="transition hover:text-[#0E1324]">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition hover:text-[#0E1324]">
            Terms &amp; Conditions
          </Link>
          <Link href="/refund" className="transition hover:text-[#0E1324]">
            Refund Policy
          </Link>
          <Link href="/contact" className="transition hover:text-[#0E1324]">
            Contact Us
          </Link>
        </nav>
      </div>
    </footer>
  );
}
