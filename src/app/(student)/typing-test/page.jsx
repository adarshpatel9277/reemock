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
      <TypingTestSimulator />
    </>
  );
}
