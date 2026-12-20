import Link from 'next/link';
import { Keyboard } from 'lucide-react';
import TypingTestSimulator from '@/components/TypingTestSimulator';
import GuestModeBanner from '@/components/GuestModeBanner';
import { getCachedUserProfile } from '@/lib/supabase/server';

export const metadata = {
  title: 'Typing Speed Test Simulator — SSC DEST, CHSL, UP Police & HC | ReeMock',
  description:
    'Zero-server-load English & Hindi typing skill test simulator with SSC Full & Half mistake evaluation, 2,000 Key Depressions benchmark, and strict exam mode.',
};

export default async function TypingTestPage() {
  const { user } = await getCachedUserProfile();

  return (
    <>
      {!user && <GuestModeBanner nextPath="/typing-test" />}

      {/* Mobile Friendly Notice (< md only; desktop unaffected) */}
      <div className="mb-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 md:hidden">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#FF6B00]">
            <Keyboard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#0E1324]">
              Physical Keyboard Required
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Exam-level typing speed tests (SSC, UP Police, High Court) require
              a laptop/desktop keyboard or an external Bluetooth/OTG keyboard.
            </p>
            <Link
              href="/speed-maths"
              className="mt-3 inline-flex items-center rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
            >
              Try Speed Maths (Mobile Ready) →
            </Link>
          </div>
        </div>
      </div>

      <TypingTestSimulator />
    </>
  );
}
