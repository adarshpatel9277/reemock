import Link from 'next/link';
import { Mail, MessageSquare } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getSiteSettings } from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const supportEmail = settings.support_email || 'support@reemock.in';
  const siteName = settings.site_name || 'ReeMock';

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0E1324]">
          Contact {siteName} Support
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Have a question about mock tests, billing receipts, question
          corrections, or batch access? Reach out to our team below.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <Mail className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="mt-3 font-bold text-[#0E1324]">Support Email</h2>
            <p className="mt-1 font-mono text-sm text-slate-700">
              {supportEmail}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Typical response within 24 business hours.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <MessageSquare className="h-5 w-5 text-[#0E1324]" />
            <h2 className="mt-3 font-bold text-[#0E1324]">Question Doubts</h2>
            <p className="mt-1 text-sm text-slate-600">
              Use the &ldquo;Report Issue&rdquo; button on any solution page for
              fast review by subject reviewers.
            </p>
          </div>
        </div>

        <Link
          href="/mocks"
          className="inline-flex rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#FF6B00]"
        >
          Back to Mock Tests
        </Link>
      </main>
      <Footer />
    </div>
  );
}
