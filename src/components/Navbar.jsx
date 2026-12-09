import { getCachedUserProfile } from '@/lib/supabase/server';
import NavbarClient from '@/components/NavbarClient';

export default async function Navbar() {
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
    <NavbarClient
      isLoggedIn={Boolean(user)}
      role={role}
      userName={userName}
      avatarUrl={avatarUrl}
    />
  );
}
