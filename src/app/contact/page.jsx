import Link from 'next/link';
import { Mail, MessageSquare } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#101827]">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#101827]">
          Contact ReeMock
        </h1>
        <p className="text-sm text-slate-600">
          Have a question about mock tests, question corrections, or batch access?
          Reach out to the ReeMock support team.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
            <Mail className="h-5 w-5 text-[#F36B21]" />
            <h2 className="mt-3 font-bold text-[#101827]">Support Email</h2>
            <p className="mt-1 text-sm text-slate-600">
              support@reemock.in
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
            <MessageSquare className="h-5 w-5 text-[#101827]" />
            <h2 className="mt-3 font-bold text-[#101827]">Question Issues</h2>
            <p className="mt-1 text-sm text-slate-600">
              Use the &ldquo;Report Issue&rdquo; button on any solution page for
              fast review by teachers.
            </p>
          </div>
        </div>

        <Link
          href="/mocks"
          className="inline-flex rounded-full bg-[#101827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1e293b]"
        >
          Back to Mock Tests
        </Link>
      </main>
      <Footer />
    </div>
  );
}
