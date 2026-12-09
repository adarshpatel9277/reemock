import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReferralAutoClaim from '@/components/ReferralAutoClaim';
import SingleDeviceGuard from '@/components/SingleDeviceGuard';
import StudentNavSidebar from '@/components/StudentNavSidebar';
import { getCachedUserProfile } from '@/lib/supabase/server';

export default async function StudentLayout({ children }) {
  const { user, profile, role } = await getCachedUserProfile();

  const userName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    '';
  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    '';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      {user && (
        <>
          <SingleDeviceGuard userId={user.id} role={role} />
          <ReferralAutoClaim
            userId={user.id}
            alreadyReferred={Boolean(profile?.referred_by)}
          />
        </>
      )}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:py-8">
        {user && (
          <StudentNavSidebar
            userName={userName}
            avatarUrl={avatarUrl}
            targetExam={profile?.target_exam || ''}
          />
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
