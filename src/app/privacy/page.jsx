import Link from 'next/link';
import LegalShell from '@/components/LegalShell';
import { getSiteSettings } from '@/lib/siteSettings';
import { SITE_NAME, SITE_URL, SUPPORT_EMAIL } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export const generateMetadata = () => ({
  title: `Privacy Policy | ${SITE_NAME}`,
  description: `How ${SITE_NAME} collects, uses, secures, and protects student account data, test analytics, and UPI payment references.`,
});

const TOC = [
  { id: 'intro', label: 'Introduction & Scope' },
  { id: 'collect', label: 'Information We Collect' },
  { id: 'use', label: 'How We Use Your Information' },
  { id: 'public-private', label: 'Public vs. Private Information' },
  { id: 'cookies', label: 'Authentication, Cookies & Local Storage' },
  { id: 'security', label: 'Data Storage, Security & Retention' },
  { id: 'providers', label: 'Third-Party Service Providers' },
  { id: 'students', label: "Children's & Student Privacy" },
  { id: 'rights', label: 'Your Rights & Data Deletion' },
  { id: 'changes', label: 'Policy Changes & Contact' },
];

export default async function PrivacyPage() {
  const settings = await getSiteSettings().catch(() => ({}));
  const supportEmail = settings?.support_email || SUPPORT_EMAIL;

  return (
    <LegalShell
      badge="Privacy & Data Protection"
      title="Privacy Policy"
      intro={`This Privacy Policy explains how ${SITE_NAME} (${SITE_URL}) collects, uses, stores, and protects your information when you browse, practice mock tests, or purchase passes on our platform.`}
      toc={TOC}
    >
      <section id="intro" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          1. Introduction &amp; Scope
        </h2>
        <p>
          {SITE_NAME} is an online exam preparation platform accessible at{' '}
          <span className="font-semibold text-[#0E1324]">{SITE_URL}</span>. By
          using our website, creating an account, or submitting a payment
          reference, you agree to the practices described in this Privacy
          Policy.
        </p>
      </section>

      <section id="collect" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          2. Information We Collect
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account &amp; Profile Details:</strong> Your name, email
            address, optional target exam preference, preferred language
            (English/Hindi), optional profile photo, and optional phone number
            when you choose to save it.
          </li>
          <li>
            <strong>Learning &amp; Assessment Activity:</strong> Mock test
            attempts, selected answers, scores, accuracy metrics, time spent per
            question, bookmarks, mistake notebook entries, and Memory Rescue
            review progress.
          </li>
          <li>
            <strong>Payment Verification Records:</strong> When you purchase a
            micro-pass via Direct UPI, we store the selected plan, payable
            amount, validity period, and the 12-digit UTR / transaction reference
            number you submit for verification. We <strong>do NOT</strong>{' '}
            collect, process, or store bank account passwords, UPI PINs, OTPs,
            or debit/credit card numbers.
          </li>
          <li>
            <strong>Basic Technical Metadata:</strong> Standard request logs
            (browser type, device category, timestamps, and rate-limit safety
            signals) required to keep the platform fast, fair, and secure.
          </li>
        </ul>
      </section>

      <section id="use" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          3. How We Use Your Information
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>To authenticate your account and maintain active sessions.</li>
          <li>
            To evaluate mock tests on our servers, calculate scores, and display
            personalized accuracy analytics and spaced-repetition sprints.
          </li>
          <li>
            To verify 12-digit UPI UTR references and unlock or extend your
            purchased passes.
          </li>
          <li>
            To compute fair leaderboard rankings and prevent duplicate attempts,
            fraudulent UTR submissions, or unauthorized account sharing.
          </li>
          <li>To respond to support inquiries and question-error reports.</li>
        </ul>
      </section>

      <section id="public-private" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          4. Public vs. Private Information
        </h2>
        <p>
          Global leaderboard rankings display only your chosen display name,
          total tests taken, score, average accuracy, and XP points. Your{' '}
          <strong>email address, phone number, private profile details, and
          payment/UTR records are never exposed publicly</strong> on
          leaderboards or public pages.
        </p>
      </section>

      <section id="cookies" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          5. Authentication, Cookies &amp; Local Storage
        </h2>
        <p>
          We use essential session cookies (with <code>SameSite=Lax</code> and
          HTTPS-only <code>Secure</code> flags in production) to keep you signed
          in. Browser <code>localStorage</code> and <code>sessionStorage</code>{' '}
          are used strictly for functional features such as active test drafts,
          language preference, single-device session checks, and free Speed
          Maths / Typing Test history. We do not sell your browsing behavior to
          invasive ad-tracking networks. On logout, student-specific draft and
          session keys are cleared from the browser.
        </p>
      </section>

      <section id="security" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          6. Data Storage, Security &amp; Retention
        </h2>
        <p>
          Data is stored in managed Supabase PostgreSQL infrastructure with
          HTTPS/TLS encryption in transit, Row-Level Security (RLS) controls,
          server-side ownership checks, rate limiting, and redacted security
          audit logging. Active test answer keys and solutions are withheld from
          active exam payloads and evaluated strictly server-side upon
          submission.
        </p>
        <p>
          We retain account and practice history for as long as your account
          remains active so you can review past results and analytics, and
          retain payment verification records as needed for accounting, fraud
          prevention, and dispute resolution.
        </p>
      </section>

      <section id="providers" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          7. Third-Party Service Providers
        </h2>
        <p>We rely on trusted infrastructure providers to operate {SITE_NAME}:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Vercel:</strong> Web hosting, edge delivery, and serverless
            runtime.
          </li>
          <li>
            <strong>Supabase:</strong> Authentication, PostgreSQL database,
            real-time battle sync, and avatar storage.
          </li>
          <li>
            <strong>Email Delivery Provider:</strong> Transactional account
            verification and password-reset emails triggered through our
            authentication provider.
          </li>
        </ul>
      </section>

      <section id="students" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          8. Children&apos;s &amp; Student Privacy
        </h2>
        <p>
          {SITE_NAME} is intended for students and exam aspirants. If you are a
          parent or guardian and believe a minor has submitted personal
          information inappropriately or without required consent, please email{' '}
          <span className="font-semibold text-[#0E1324]">{supportEmail}</span>{' '}
          so we can review and remove the account promptly.
        </p>
      </section>

      <section id="rights" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          9. Your Rights &amp; Data Deletion
        </h2>
        <p>You may at any time:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Access and update your profile details (name, target exam, language,
            avatar) from your Profile page.
          </li>
          <li>Review your submitted mock tests and accuracy analytics.</li>
          <li>
            Request account deletion or removal of personal data by emailing{' '}
            <span className="font-semibold text-[#0E1324]">{supportEmail}</span>{' '}
            from your registered email address.
          </li>
        </ul>
      </section>

      <section id="changes" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          10. Policy Changes &amp; Contact
        </h2>
        <p>
          We may update this Privacy Policy as {SITE_NAME} grows or as legal
          requirements evolve. Material updates will be reflected by updating
          the &ldquo;Last Updated&rdquo; date above. For privacy questions,
          contact{' '}
          <a
            href={`mailto:${supportEmail}`}
            className="font-semibold text-[#FF6B00] hover:underline"
          >
            {supportEmail}
          </a>{' '}
          or visit our{' '}
          <Link href="/contact" className="font-semibold text-[#FF6B00] hover:underline">
            Contact Us
          </Link>{' '}
          page.
        </p>
      </section>
    </LegalShell>
  );
}
