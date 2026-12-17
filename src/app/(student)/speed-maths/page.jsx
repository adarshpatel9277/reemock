import SpeedMathsGym from '@/components/SpeedMathsGym';
import GuestModeBanner from '@/components/GuestModeBanner';
import { getCachedUserProfile } from '@/lib/supabase/server';

export const metadata = {
  title: 'Speed Maths & Calculation Gym | ReeMock',
  description:
    'Zero-server-load mental calculation drills for SSC, Banking, and Railways across squares, cubes, percentage fractions, tables, BODMAS, and approximation.',
};

export default async function SpeedMathsPage() {
  const { user } = await getCachedUserProfile();

  return (
    <>
      {!user && <GuestModeBanner nextPath="/speed-maths" />}
      <SpeedMathsGym />
    </>
  );
}
