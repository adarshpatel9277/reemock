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
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50 ${className}`}
    >
      <LogOut className="h-4 w-4" />
      <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  );
}
