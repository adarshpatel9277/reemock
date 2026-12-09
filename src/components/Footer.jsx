import Link from 'next/link';
import { Send } from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-6 text-sm text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
          <ReeMockLogo href="/" size="sm" />
          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
          <span className="text-xs font-medium text-slate-500">
            Practice. Prepare. Perform.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5">
          <div className="flex items-center gap-2 text-slate-500">
            <Link
              href="/mocks"
              aria-label="ReeMock Video Solutions"
              className="rounded-lg p-1.5 transition hover:bg-[#F5F7FA] hover:text-[#101827]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
              </svg>
            </Link>
            <Link
              href="/live"
              aria-label="ReeMock Live Updates"
              className="rounded-lg p-1.5 transition hover:bg-[#F5F7FA] hover:text-[#101827]"
            >
              <Send className="h-4 w-4" />
            </Link>
            <a
              href="https://github.com/adarshpatel9277/reemock"
              target="_blank"
              rel="noreferrer"
              aria-label="ReeMock GitHub"
              className="rounded-lg p-1.5 transition hover:bg-[#F5F7FA] hover:text-[#101827]"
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

          <nav className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <Link href="/about" className="transition hover:text-[#101827]">
              About
            </Link>
            <Link href="/privacy" className="transition hover:text-[#101827]">
              Privacy
            </Link>
            <Link href="/contact" className="transition hover:text-[#101827]">
              Contact
            </Link>
          </nav>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} ReeMock. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
