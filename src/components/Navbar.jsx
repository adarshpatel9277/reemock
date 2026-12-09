import { getCachedUserProfile } from '@/lib/supabase/server';
import NavbarClient from '@/components/NavbarClient';

export default async function Navbar() {
  const { user, role } = await getCachedUserProfile();
  return <NavbarClient isLoggedIn={Boolean(user)} role={role} />;
}
