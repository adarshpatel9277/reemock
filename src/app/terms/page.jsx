import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0E1324]">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          By creating an account on ReeMock, you agree to use mock tests, PYQ
          materials, and analytics strictly for personal exam preparation.
        </p>
        <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 text-sm text-slate-700">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Student accounts are limited to a single active device session to
              prevent unauthorized credential sharing.
            </li>
            <li>
              Protected PDF materials and mock test content may not be
              reproduced or redistributed commercially.
            </li>
            <li>
              Batch validity periods and All-Access Passes remain active for
              their stated duration from enrollment.
            </li>
          </ul>
        </div>
        <Link
          href="/signup"
          className="inline-flex rounded-full bg-[#FF6B00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#EA580C]"
        >
          Back to Create Account
        </Link>
      </main>
      <Footer />
    </div>
  );
}
