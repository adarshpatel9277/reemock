import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getSiteSettings } from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

export default async function RefundPolicyPage() {
  const settings = await getSiteSettings();
  const supportEmail = settings.support_email || 'support@reemock.in';
  const siteName = settings.site_name || 'ReeMock';

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <div>
          <span className="inline-block rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
            Transparent Billing Policy
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0E1324]">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            At {siteName}, all Paid Exam Batches and All-Access Passes grant
            instant digital access to mock tests, analytics, and downloadable
            study notes. Please review our straightforward refund guidelines
            before completing checkout.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-sm leading-relaxed text-slate-700">
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong>Duplicate or Accidental Charges:</strong> If you were
              charged twice for the same batch due to a payment gateway or
              network glitch, the duplicate amount is refunded 100% within 5–7
              business days.
            </li>
            <li>
              <strong>48-Hour Technical Access Guarantee:</strong> If a verified
              billing payment fails to unlock your batch and our support team
              cannot resolve it within 48 hours, you are eligible for a full
              refund.
            </li>
            <li>
              <strong>Digital Content Consumption:</strong> Once paid mock tests
              or protected PYQ materials have been accessed or downloaded,
              batch fees are generally non-refundable. Try our Free Mock Tests
              or 24-Hour Free Trial Pass first.
            </li>
            <li>
              <strong>How to Request Assistance:</strong> Email{' '}
              <span className="font-bold text-[#0E1324]">{supportEmail}</span>{' '}
              with your registered email and 12-digit UPI UTR number (or legacy
              Razorpay Payment ID / GST Invoice number).
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
          >
            Contact Support
          </Link>
          <Link
            href="/batches"
            className="inline-flex rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            View Batches &amp; Pricing
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
