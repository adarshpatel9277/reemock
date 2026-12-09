import Navbar from '@/components/Navbar';
import ReferralAutoClaim from '@/components/ReferralAutoClaim';
import { getCachedUserProfile } from '@/lib/supabase/server';

export default async function StudentLayout({ children }) {
  const { user, profile } = await getCachedUserProfile();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      {user && (
        <ReferralAutoClaim
          userId={user.id}
          alreadyReferred={Boolean(profile?.referred_by)}
        />
      )}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
