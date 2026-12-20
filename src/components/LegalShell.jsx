import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { LAST_UPDATED } from '@/lib/site-config';

export default function LegalShell({
  badge,
  title,
  intro,
  toc = [],
  summaryBox = null,
  children,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {badge && (
              <span className="inline-block rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                {badge}
              </span>
            )}
            <span className="inline-block rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-slate-600">
              Last Updated: {LAST_UPDATED}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
            {title}
          </h1>
          {intro && (
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {intro}
            </p>
          )}
        </div>

        {summaryBox && <div className="mt-6">{summaryBox}</div>}

        {toc.length > 0 && (
          <nav
            aria-label="Table of contents"
            className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Table of Contents
            </p>
            <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
              {toc.map((item, idx) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex items-baseline gap-2 text-slate-700 transition hover:text-[#FF6B00]"
                  >
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
          {children}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-6 text-xs font-medium text-slate-500">
          <div className="flex flex-wrap gap-4">
            <Link href="/about" className="hover:text-[#0E1324]">
              About
            </Link>
            <Link href="/privacy" className="hover:text-[#0E1324]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#0E1324]">
              Terms &amp; Conditions
            </Link>
            <Link href="/refund" className="hover:text-[#0E1324]">
              Refund Policy
            </Link>
            <Link href="/contact" className="hover:text-[#0E1324]">
              Contact Us
            </Link>
          </div>
          <Link href="/exams" className="font-bold text-[#FF6B00] hover:underline">
            Explore Mock Tests →
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
