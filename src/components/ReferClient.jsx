'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  Gift,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function ReferClient({
  referralCode,
  referredBy,
  referrals = [],
  totalRewardDays = 0,
}) {
  const router = useRouter();
  const settings = useSiteSettings();
  const siteName = settings.site_name || 'ReeMock';

  const [copied, setCopied] = useState(false);
  const [friendCode, setFriendCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimMsg, setClaimMsg] = useState('');
  const [claimErr, setClaimErr] = useState('');

  function getShareUrl() {
    if (typeof window === 'undefined') {
      return `/signup?ref=${referralCode}`;
    }
    return `${window.location.origin}/signup?ref=${referralCode}`;
  }

  async function handleCopyLink() {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      window.prompt('Copy your referral link:', shareUrl);
    }
  }

  function handleShareWhatsApp() {
    const shareUrl = getShareUrl();
    const text = `Join ${siteName} for bilingual (EN/HI) mock tests & PYQs! Sign up with my code ${referralCode} and we BOTH get +7 Days FREE All-Access Pass: ${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  async function handleClaimCode(e) {
    e.preventDefault();
    setClaimMsg('');
    setClaimErr('');
    setClaiming(true);

    try {
      const res = await fetch('/api/referrals/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refCode: friendCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimErr(data.error || 'Failed to apply referral code.');
        return;
      }
      setClaimMsg(data.message || 'Referral applied! +7 days unlocked.');
      setFriendCode('');
      router.refresh();
    } catch {
      setClaimErr('Network error while applying referral code.');
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-[#FFF7ED] via-white to-[#F3F8FF] p-6 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
          <Gift className="h-3.5 w-3.5" />
          Refer &amp; Earn Program
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          Invite Friends, Earn +7 Days Free All-Access Pass
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Share your unique referral link. When a friend signs up with your
          code, <strong>both of you</strong> instantly unlock +7 days of
          All-Access Pass!
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Unique Referral Code
            </p>
            <p className="mt-1.5 font-mono text-2xl font-extrabold tracking-widest text-[#FF6B00]">
              {referralCode}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Shareable Sign-Up Link
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Share2 className="h-4 w-4" />
                <span>Share on WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-blue-600" />
            <span>Successful Referrals</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#0E1324]">
            {referrals.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Sparkles className="h-4 w-4 text-[#FF6B00]" />
            <span>Total Free Days Earned</span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            +{totalRewardDays} Days
          </p>
        </div>
      </div>

      {/* Manual Friend Referral Code Claim */}
      {!referredBy && (
        <form
          onSubmit={handleClaimCode}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-bold text-[#0E1324]">
            Apply a Friend&apos;s Referral Code
          </h2>
          <p className="text-xs text-slate-500">
            Have a friend&apos;s code? Enter it once to unlock +7 days of free
            All-Access Pass for both of you.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={friendCode}
              onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
              placeholder="Enter friend's referral code"
              className="w-full max-w-xs rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm uppercase text-[#0E1324] placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={claiming}
              className="rounded-xl bg-[#0E1324] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {claiming ? 'Applying...' : 'Claim +7 Days'}
            </button>
          </div>
          {claimMsg && (
            <p className="text-xs font-semibold text-emerald-700">{claimMsg}</p>
          )}
          {claimErr && (
            <p className="text-xs font-semibold text-rose-600">{claimErr}</p>
          )}
        </form>
      )}

      {/* Referral History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-[#F8FAFC] px-5 py-3">
          <h2 className="text-sm font-bold text-[#0E1324]">
            Your Successful Referrals
          </h2>
        </div>

        {referrals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Friend</th>
                  <th className="px-4 py-3">Reward</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((ref) => (
                  <tr key={ref.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-semibold text-[#0E1324]">
                      {ref.referredName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      +{ref.reward_days} Days
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold uppercase text-emerald-700">
                        {ref.status || 'rewarded'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">
                      {new Date(ref.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-slate-500">
            No referrals yet. Share your link above to earn your first +7 free
            days!
          </p>
        )}
      </div>
    </div>
  );
}
