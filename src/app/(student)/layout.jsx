import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReferralAutoClaim from '@/components/ReferralAutoClaim';
import SingleDeviceGuard from '@/components/SingleDeviceGuard';
import { getCachedUserProfile } from '@/lib/supabase/server';

export default async function StudentLayout({ children }) {
  const { user, profile, role } = await getCachedUserProfile();

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8FAFC] text-[#0E1324]">
      <Navbar useServerAuth={true} />
      {user && (
        <>
          <SingleDeviceGuard userId={user.id} role={role} />
          <ReferralAutoClaim
            userId={user.id}
            alreadyReferred={Boolean(profile?.referred_by)}
          />
        </>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
