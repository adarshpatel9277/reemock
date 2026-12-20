import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0E1324]">
          Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          ReeMock respects your privacy. Account details (name and email), mock
          test attempts, accuracy analytics, and payment records are stored
          securely and used solely to deliver your practice tests, leaderboards,
          and receipts.
        </p>
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm text-slate-700">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Answer keys are evaluated strictly on our servers during test
              submission.
            </li>
            <li>
              Single-device session protection prevents unauthorized account
              sharing on student accounts.
            </li>
            <li>
              Payment submissions are verified via 12-digit UPI UTR references
              (alongside verified legacy Razorpay receipts).
            </li>
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
}
