import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#101827]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <span className="inline-block rounded-full bg-[#FFF4EC] px-3 py-1 text-xs font-semibold text-[#F36B21]">
          About ReeMock
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101827]">
          Zero Noise. Pure Practice.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          ReeMock is a focused bilingual (English + Hindi) Computer Based Test
          (CBT) and Previous Year Question platform built for Indian competitive
          exam aspirants preparing for SSC, Banking, Railway, UPSC, UPPSC, and
          Police examinations.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
            <h2 className="font-bold text-[#101827]">Exam-Hall CBT Engine</h2>
            <p className="mt-1 text-sm text-slate-600">
              Full-screen interface with live EN/HI switching, question palette,
              server-verified grading, and instant topper comparison.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
            <h2 className="font-bold text-[#101827]">Built for Speed &amp; Accuracy</h2>
            <p className="mt-1 text-sm text-slate-600">
              Weak-section detector, automatic mistake notebook, chapter-wise
              PYQ practice, and clean accuracy trends.
            </p>
          </div>
        </div>
        <div className="mt-8">
          <Link
            href="/mocks"
            className="inline-flex rounded-full bg-[#F36B21] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#dc5b17]"
          >
            Explore Mock Tests
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
