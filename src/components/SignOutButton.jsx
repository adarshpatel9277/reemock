'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function SignOutButton({ className = '' }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      try {
        window.localStorage.removeItem('nullmock_device_token');
      } catch {
        // Ignore storage errors
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/sign-in');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#101827] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 ${className}`}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  );
}
