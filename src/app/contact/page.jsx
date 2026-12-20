import Link from 'next/link';
import { Clock, HelpCircle, Mail, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CopyEmailButton from '@/components/CopyEmailButton';
import ContactFormClient from '@/components/ContactFormClient';
import { getSiteSettings } from '@/lib/siteSettings';
import {
  LAST_UPDATED,
  RESPONSE_TIME,
  SITE_NAME,
  SUPPORT_EMAIL,
} from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export const generateMetadata = () => ({
  title: `Contact Us | ${SITE_NAME}`,
  description: `Reach ${SITE_NAME} support for UPI/UTR pass activation, question error reports, account recovery, or refund requests.`,
});

const HELP_TOPICS = [
  'Payment / UTR Activation',
  'Question Error Report',
  'Account & Password Help',
  'Refund Requests',
  'Feedback & Partnerships',
];

export default async function ContactPage() {
  const settings = await getSiteSettings().catch(() => ({}));
  const supportEmail = settings?.support_email || SUPPORT_EMAIL;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-block rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              Support &amp; Help
            </span>
            <span className="inline-block rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-slate-600">
              Last Updated: {LAST_UPDATED}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
            Contact {SITE_NAME}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Need help activating a ₹9 or ₹29 pass, reporting a question typo, or
            recovering your account? Send us a message and we&apos;ll get back to
            you promptly.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-5">
          {/* Left column: Support cards */}
          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#FF6B00]">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <h2 className="mt-3 text-sm font-extrabold text-[#0E1324]">
                Email Support
              </h2>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-[#0E1324]">
                {supportEmail}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <CopyEmailButton email={supportEmail} />
                <a
                  href={`mailto:${supportEmail}`}
                  className="rounded-lg bg-[#0E1324] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
                >
                  Open Mail App
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0E1324]">
                <Clock className="h-4.5 w-4.5" />
              </div>
              <h2 className="mt-3 text-sm font-extrabold text-[#0E1324]">
                Expected Response Time
              </h2>
              <p className="mt-1 text-sm font-semibold text-[#FF6B00]">
                {RESPONSE_TIME}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Include your registered email and 12-digit UTR number for faster
                payment review.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0E1324]">
                <HelpCircle className="h-4 w-4 text-[#FF6B00]" />
                <span>Quick Self-Help Topics</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs font-medium text-slate-700">
                {HELP_TOPICS.map((topic) => (
                  <li key={topic} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B00]" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-3 border-t border-[#E2E8F0] pt-3.5 text-xs font-semibold text-[#FF6B00]">
                <Link href="/refund" className="hover:underline">
                  Refund Policy
                </Link>
                <Link href="/privacy" className="hover:underline">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="hover:underline">
                  Terms
                </Link>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                We will never ask for your password, OTP, UPI PIN, or bank
                credentials over email.
              </span>
            </div>
          </div>

          {/* Right column: Working contact form */}
          <div className="lg:col-span-3">
            <ContactFormClient supportEmail={supportEmail} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
