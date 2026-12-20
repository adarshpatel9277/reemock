import Link from 'next/link';
import LegalShell from '@/components/LegalShell';
import { getSiteSettings } from '@/lib/siteSettings';
import {
  JURISDICTION,
  SITE_NAME,
  SITE_URL,
  SUPPORT_EMAIL,
} from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export const generateMetadata = () => ({
  title: `Terms & Conditions | ${SITE_NAME}`,
  description: `Terms governing accounts, 24-hour free trial, ₹9/₹29 passes, fair testing, UPI verification, and platform use on ${SITE_NAME}.`,
});

const TOC = [
  { id: 'acceptance', label: 'Acceptance of Terms' },
  { id: 'accounts', label: 'Account Registration & Security' },
  { id: 'conduct', label: 'Permitted Use & Prohibited Conduct' },
  { id: 'passes', label: 'Free Trial & Paid Micro-Passes' },
  { id: 'scoring', label: 'Fair Testing & Scoring Integrity' },
  { id: 'payments', label: 'Payments & UTR Verification' },
  { id: 'ip', label: 'Intellectual Property & Non-Affiliation' },
  { id: 'disclaimer', label: 'Accuracy Disclaimer & Liability' },
  { id: 'availability', label: 'Service Availability & Updates' },
  { id: 'termination', label: 'Suspension & Termination' },
  { id: 'law', label: 'Governing Law & Contact' },
];

export default async function TermsPage() {
  const settings = await getSiteSettings().catch(() => ({}));
  const supportEmail = settings?.support_email || SUPPORT_EMAIL;

  return (
    <LegalShell
      badge="Terms of Service"
      title="Terms & Conditions"
      intro={`Please read these Terms & Conditions carefully before accessing or using ${SITE_NAME} (${SITE_URL}). They govern your account, free trial, paid micro-passes, mock tests, and platform conduct.`}
      toc={TOC}
    >
      <section id="acceptance" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          1. Acceptance of Terms
        </h2>
        <p>
          By creating an account, browsing, attempting mock tests, or buying a
          pass on {SITE_NAME}, you agree to be bound by these Terms &amp;
          Conditions, our{' '}
          <Link href="/privacy" className="font-semibold text-[#FF6B00] hover:underline">
            Privacy Policy
          </Link>
          , and our{' '}
          <Link href="/refund" className="font-semibold text-[#FF6B00] hover:underline">
            Refund &amp; Cancellation Policy
          </Link>
          . If you do not agree, please discontinue use of the platform.
        </p>
      </section>

      <section id="accounts" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          2. Account Registration &amp; Security
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Each student account is intended for <strong>one individual</strong>{' '}
            using accurate registration details.
          </li>
          <li>
            You are responsible for keeping your login credentials confidential
            and for all activity carried out through your account.
          </li>
          <li>
            Student accounts enforce single active device session protection to
            prevent credential sharing. Always use the Sign Out button on
            shared computers, libraries, or cyber cafés.
          </li>
        </ul>
      </section>

      <section id="conduct" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          3. Permitted Use &amp; Prohibited Conduct
        </h2>
        <p>
          {SITE_NAME} is provided solely for personal educational preparation.
          You agree <strong>not</strong> to:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Scrape, crawl, copy, mass-download, resell, or redistribute our
            questions, mock tests, solutions, or PYQ compilations.
          </li>
          <li>
            Use automated bots, scripts, or browser extensions to harvest
            questions or artificially inflate leaderboard scores.
          </li>
          <li>
            Share paid account credentials or bypass access controls, exam
            timers, rate limits, or paywall gates.
          </li>
          <li>
            Upload malicious files/URLs or submit fake, recycled, or altered
            12-digit UPI UTR numbers.
          </li>
        </ul>
      </section>

      <section id="passes" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          4. Free Trial &amp; Paid Micro-Passes
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>24-Hour Free Trial:</strong> New accounts receive 24 hours
            of free access starting from account registration so you can test
            mock tests and features before buying.
          </li>
          <li>
            <strong>Competitive Category Passes (₹9):</strong> Grants 30 days of
            access to the selected competitive exam category (SSC, Police,
            Railways, Banking, UPSC &amp; State PSC, Teaching, Defence, or
            Engineering &amp; Medical).
          </li>
          <li>
            <strong>University Course Passes (₹9):</strong> Grants 30 days of
            access to one selected NEP-2020 course (B.A., B.Sc., B.C.A., B.Com.,
            or B.B.A.).
          </li>
          <li>
            <strong>Complete University Pass (₹29):</strong> Grants 30 days of
            access to all 5 university courses across Semesters 1–6.
          </li>
          <li>
            <strong>Automatic Expiry (No Auto-Renew):</strong> Passes are
            one-time purchases that expire automatically after their stated
            validity period with zero recurring billing.
          </li>
        </ul>
      </section>

      <section id="scoring" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          5. Fair Testing &amp; Scoring Integrity
        </h2>
        <p>
          Final scores, accuracy percentages, and correct/wrong/unattempted
          counts are calculated strictly on our servers using the authoritative
          answer key and exam marking scheme. Submission deadlines are verified
          against the server clock (with a brief 60-second grace window for
          network latency). If an editorial review corrects an official answer
          key error, {SITE_NAME} may update affected questions and log the
          change for transparency. Leaderboard rankings are computed uniformly
          for all students.
        </p>
      </section>

      <section id="payments" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          6. Payments &amp; UTR Verification
        </h2>
        <p>
          Prices displayed at checkout are fetched authoritatively from our
          server catalog. When paying via Direct UPI, you must transfer the
          exact payable amount and submit the authentic 12-digit UTR /
          transaction reference number. Passes are unlocked after verification.
          Duplicate, invalid, or fraudulent UTR submissions will be rejected and
          may lead to account suspension.
        </p>
      </section>

      <section id="ip" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          7. Intellectual Property &amp; Non-Affiliation
        </h2>
        <p>
          The {SITE_NAME} name, logo, interface design, software, curated mock
          test arrangements, analytics, and explanatory content belong to{' '}
          {SITE_NAME}. {SITE_NAME} is an independent platform and is not
          affiliated with SSC, UPSC, NTA, RRB, IBPS, UP Police, or any
          government body or university.
        </p>
      </section>

      <section id="disclaimer" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          8. Accuracy Disclaimer &amp; Limitation of Liability
        </h2>
        <p>
          Mock tests, PYQ practice sets, expected questions, and solutions are
          provided on an &ldquo;as-is&rdquo; basis for educational preparation
          only. While we work carefully to keep questions accurate and aligned
          with exam patterns, {SITE_NAME} does not guarantee exam selection,
          ranks, or exact equivalence with official examination scores or
          cutoffs. To the fullest extent permitted by law, {SITE_NAME}&apos;s
          aggregate liability relating to a paid pass shall not exceed the
          amount actually paid for that specific pass.
        </p>
      </section>

      <section id="availability" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          9. Service Availability &amp; Updates
        </h2>
        <p>
          We may update features, expand question banks, adjust future pass
          pricing, or perform scheduled maintenance to improve reliability.
          Changes to pricing do not retroactively shorten active paid passes.
        </p>
      </section>

      <section id="termination" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          10. Suspension &amp; Termination
        </h2>
        <p>
          {SITE_NAME} reserves the right to suspend or terminate accounts that
          violate these Terms — including fraudulent UTR submissions, automated
          scraping, credential sharing, or abusive conduct. You may also stop
          using the platform or request account deletion anytime via{' '}
          <a
            href={`mailto:${supportEmail}`}
            className="font-semibold text-[#FF6B00] hover:underline"
          >
            {supportEmail}
          </a>
          .
        </p>
      </section>

      <section id="law" className="scroll-mt-24 space-y-2.5">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          11. Governing Law &amp; Contact
        </h2>
        <p>
          These Terms are governed by the laws of <strong>{JURISDICTION}</strong>.
          For questions regarding these Terms, reach us at{' '}
          <a
            href={`mailto:${supportEmail}`}
            className="font-semibold text-[#FF6B00] hover:underline"
          >
            {supportEmail}
          </a>{' '}
          or via our{' '}
          <Link href="/contact" className="font-semibold text-[#FF6B00] hover:underline">
            Contact Us
          </Link>{' '}
          page.
        </p>
      </section>
    </LegalShell>
  );
}
