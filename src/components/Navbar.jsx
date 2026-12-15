import { getCachedUserProfile, getCachedUserStreak } from '@/lib/supabase/server';
import NavbarClient from '@/components/NavbarClient';

export default async function Navbar() {
  const [{ user, role }, { streakDays, completedToday }] = await Promise.all([
    getCachedUserProfile(),
    getCachedUserStreak(),
  ]);

  return (
    <NavbarClient
      isLoggedIn={Boolean(user)}
      role={role}
      streakDays={streakDays}
      streakCompletedToday={completedToday}
    />
  );
}
