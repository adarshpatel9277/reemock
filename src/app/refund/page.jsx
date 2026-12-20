import Link from 'next/link';
import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import LegalShell from '@/components/LegalShell';
import { getSiteSettings } from '@/lib/siteSettings';
import { SITE_NAME, SUPPORT_EMAIL } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export const generateMetadata = () => ({
  title: `Refund & Cancellation Policy | ${SITE_NAME}`,
  description: `Clear, transparent refund and cancellation rules for ${SITE_NAME} digital passes, duplicate payments, and UTR verification.`,
});

const TOC = [
  { id: 'digital-nature', label: 'Nature of Digital Products' },
  { id: 'eligible', label: 'When Refunds Are Eligible' },
  { id: 'not-eligible', label: 'When Refunds Are Not Eligible' },
  { id: 'cancellation', label: 'Cancellation Policy' },
  { id: 'how-to-request', label: 'How to Request a Refund' },
  { id: 'timeline', label: 'Review & Refund Timeline' },
];

export default async function RefundPage() {
  const settings = await getSiteSettings().catch(() => ({}));
  const supportEmail = settings?.support_email || SUPPORT_EMAIL;

  const summaryBox = (
    <div className="flex items-start gap-3 rounded-2xl border border-[#FF6B00]/30 bg-[#FFF7ED] p-5">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B00]" />
      <div>
        <p className="text-sm font-extrabold text-[#0E1324]">
          Digital Access &bull; Transparent Review &bull; Duplicate Payment Protection
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">
          Try {SITE_NAME} with your <strong>24-hour free trial</strong> first.
          Duplicate charges and unfulfilled verified payments are protected and
          reviewed promptly within 2–3 business days.
        </p>
      </div>
    </div>
  );

  return (
    <LegalShell
      badge="Billing & Refunds"
      title="Refund & Cancellation Policy"
      intro={`We keep pricing simple and honest (₹9 category/course passes and ₹29 Complete University Pass). Here is exactly how refunds and cancellations work on ${SITE_NAME}.`}
      toc={TOC}
      summaryBox={summaryBox}
    >
      <section id="digital-nature" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          1. Nature of Digital Products
        </h2>
        <p>
          All passes on {SITE_NAME} unlock immediate digital access to online
          mock tests, bilingual question banks, PYQ practice sets, and
          performance analytics. Because digital preparation content cannot be
          returned once accessed, every new student receives a{' '}
          <strong>24-hour free trial</strong> upon signup (plus permanently free
          Speed Maths and Typing Test tools) so you can evaluate the platform
          before purchasing.
        </p>
      </section>

      <section id="eligible" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          2. When Refunds Are Eligible
        </h2>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <ul className="space-y-2.5 text-slate-800">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Duplicate Payment / Accidental Double Charge:</strong>{' '}
                If you were debited more than once for the same pass and
                validity period, the duplicate amount is eligible for a full
                refund.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Debited Payment Without Activation:</strong> If your
                payment was successfully debited and the pass was not activated
                within <strong>48 hours</strong> of submitting a valid 12-digit
                UTR — and our admin team cannot verify/fulfill access — you are
                eligible for a full refund.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Confirmed Technical Billing Error:</strong> Any verified
                overcharge or billing error caused by our system.
              </span>
            </li>
          </ul>
        </div>
      </section>

      <section id="not-eligible" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          3. When Refunds Are Not Eligible
        </h2>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
          <ul className="space-y-2.5 text-slate-800">
            <li className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                <strong>Change of Mind After Activation:</strong> Once a pass
                has been activated and accessed, fees are non-refundable.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                <strong>Expired Passes:</strong> Passes whose 30-day validity
                period has already ended.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                <strong>Terms Violations:</strong> Accounts suspended for
                fraudulent/fake UTR submissions, scraping, credential sharing,
                or bypassing exam/access rules.
              </span>
            </li>
          </ul>
        </div>
      </section>

      <section id="cancellation" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          4. Cancellation Policy
        </h2>
        <p>
          All {SITE_NAME} micro-passes are{' '}
          <strong>one-time purchases that do NOT auto-renew</strong>. There are
          zero recurring subscriptions or automatic debits to cancel. When your
          pass expires after its stated validity period, access pauses cleanly
          until you choose to purchase another pass.
        </p>
      </section>

      <section id="how-to-request" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          5. How to Request a Refund
        </h2>
        <p>
          Send an email to{' '}
          <a
            href={`mailto:${supportEmail}`}
            className="font-semibold text-[#FF6B00] hover:underline"
          >
            {supportEmail}
          </a>{' '}
          within <strong>7 days</strong> of the payment date with the following
          details:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Registered {SITE_NAME} Email Address</li>
          <li>Pass Name (e.g., SSC Category Pass or Complete University Pass)</li>
          <li>Payment Date &amp; Exact Amount Paid (₹)</li>
          <li>Authentic 12-digit UPI UTR / Transaction Reference Number</li>
          <li>Brief reason for your request</li>
        </ul>
        <p className="pt-1">
          You can also prepare your request using our{' '}
          <Link href="/contact" className="font-semibold text-[#FF6B00] hover:underline">
            Contact Us
          </Link>{' '}
          form under the <strong>Refund Requests</strong> topic.
        </p>
      </section>

      <section id="timeline" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          6. Review &amp; Refund Timeline
        </h2>
        <div className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B00]" />
          <div className="space-y-1.5 text-sm">
            <p>
              <strong>Verification Review:</strong> Within{' '}
              <strong>2–3 business days</strong> of receiving your complete UTR
              details.
            </p>
            <p>
              <strong>Approved Refund Processing:</strong> Processed back to the
              original payment source within{' '}
              <strong>5–7 business days</strong> after approval (exact bank
              settlement depends on your UPI app / bank).
            </p>
          </div>
        </div>
      </section>
    </LegalShell>
  );
}
