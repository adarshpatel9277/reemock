'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  Home,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import SignOutButton from '@/components/SignOutButton';
import UserAvatar from '@/components/UserAvatar';
import { setSiteLang, useSiteLang } from '@/components/SiteLangProvider';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function NavbarClient({
  isLoggedIn = false,
  role = null,
  userName = '',
  avatarUrl = '',
}) {
  const pathname = usePathname();
  const lang = useSiteLang();
  const settings = useSiteSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mockMenuOpen, setMockMenuOpen] = useState(false);

  const flags = settings.feature_flags || {};
  const isStaff = role === 'admin' || role === 'teacher';
  const isMockActive =
    pathname?.startsWith('/mocks') ||
    pathname?.startsWith('/live') ||
    pathname?.startsWith('/daily-quiz');

  const navLinkClass = (active) =>
    `inline-flex items-center gap-1.5 border-b-2 px-1 py-1.5 text-sm font-medium transition ${
      active
        ? 'border-[var(--brand-accent,#FF6B00)] font-semibold text-[#0E1324]'
        : 'border-transparent text-slate-600 hover:text-[#0E1324]'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <ReeMockLogo href="/" />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 md:flex lg:gap-6">
          <Link href="/" className={navLinkClass(pathname === '/')}>
            <Home className="h-4 w-4 text-[#0E1324]" />
            <span>{lang === 'hi' ? 'होम' : 'Home'}</span>
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setMockMenuOpen(true)}
            onMouseLeave={() => setMockMenuOpen(false)}
          >
            <div className="flex items-center gap-0.5">
              <Link href="/mocks" className={navLinkClass(isMockActive)}>
                <span>{lang === 'hi' ? 'मॉक टेस्ट' : 'Mock Tests'}</span>
              </Link>
              <button
                type="button"
                aria-label="Mock tests menu"
                onClick={() => setMockMenuOpen((prev) => !prev)}
                className="rounded p-1 text-slate-500 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>

            {mockMenuOpen && (
              <div className="absolute left-0 top-full w-48 pt-1.5">
                <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
                  <Link
                    href="/mocks"
                    onClick={() => setMockMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-[#0E1324] hover:bg-[#F8FAFC]"
                  >
                    {lang === 'hi' ? 'सभी मॉक टेस्ट' : 'All Mock Tests'}
                  </Link>
                  {flags.live_mocks_enabled !== false && (
                    <Link
                      href="/live"
                      onClick={() => setMockMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#0E1324] hover:bg-[#F8FAFC]"
                    >
                      {lang === 'hi'
                        ? 'लाइव ऑल-इंडिया टेस्ट'
                        : 'Live All-India Tests'}
                    </Link>
                  )}
                  {flags.daily_quiz_enabled !== false && (
                    <Link
                      href="/daily-quiz"
                      onClick={() => setMockMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#0E1324] hover:bg-[#F8FAFC]"
                    >
                      {lang === 'hi' ? 'डेली फ्री क्विज़' : 'Daily Free Quiz'}
                    </Link>
                  )}
                  {isLoggedIn && (
                    <>
                      <div className="my-1 h-px bg-slate-100" />
                      <Link
                        href="/bookmarks"
                        onClick={() => setMockMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F8FAFC]"
                      >
                        Bookmarks
                      </Link>
                      <Link
                        href="/mistakes"
                        onClick={() => setMockMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F8FAFC]"
                      >
                        Mistake Notebook
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {flags.pyq_library_enabled !== false && (
            <Link href="/pyq" className={navLinkClass(pathname?.startsWith('/pyq'))}>
              <span>PYQ</span>
            </Link>
          )}

          <Link
            href="/batches"
            className={navLinkClass(pathname?.startsWith('/batches'))}
          >
            <span>{lang === 'hi' ? 'बैच' : 'Batches'}</span>
          </Link>

          {flags.leaderboard_enabled !== false && (
            <Link
              href="/leaderboard"
              className={navLinkClass(pathname?.startsWith('/leaderboard'))}
            >
              <span>{lang === 'hi' ? 'लीडरबोर्ड' : 'Leaderboard'}</span>
            </Link>
          )}

          {isLoggedIn && (
            <Link
              href="/dashboard"
              className={navLinkClass(pathname?.startsWith('/dashboard'))}
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>{lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard'}</span>
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setSiteLang('en')}
              className={`rounded-full px-3 py-1 transition ${
                lang === 'en'
                  ? 'bg-[#0E1324] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0E1324]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setSiteLang('hi')}
              className={`rounded-full px-3 py-1 transition ${
                lang === 'hi'
                  ? 'bg-[#0E1324] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0E1324]'
              }`}
            >
              हिंदी
            </button>
          </div>

          {isLoggedIn ? (
            <div className="flex items-center gap-2">
              {isStaff && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#FF6B00] transition hover:bg-orange-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{role === 'admin' ? 'Admin' : 'Teacher'}</span>
                </Link>
              )}
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] py-1 pl-1 pr-3 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00]/50 hover:bg-white"
              >
                <UserAvatar src={avatarUrl} name={userName} size={24} />
                <span className="max-w-[100px] truncate">
                  {userName || 'Profile'}
                </span>
              </Link>
              <SignOutButton />
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00]/60 hover:bg-orange-50"
            >
              <User className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>{lang === 'hi' ? 'साइन इन' : 'Sign In'}</span>
            </Link>
          )}
        </div>

        {/* Mobile Header Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setSiteLang(lang === 'en' ? 'hi' : 'en')}
            className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0E1324]"
          >
            {lang === 'en' ? 'EN | हिं' : 'हिं | EN'}
          </button>
          {isLoggedIn ? (
            <Link href="/profile" aria-label="Profile">
              <UserAvatar src={avatarUrl} name={userName} size={28} />
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full bg-[#0E1324] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <User className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-200 p-1.5 text-[#0E1324] hover:bg-[#F8FAFC]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="grid gap-1.5 text-sm font-medium text-[#0E1324]">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
            >
              Home
            </Link>
            <Link
              href="/mocks"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
            >
              Mock Tests
            </Link>
            {flags.live_mocks_enabled !== false && (
              <Link
                href="/live"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
              >
                Live All-India Tests
              </Link>
            )}
            {flags.pyq_library_enabled !== false && (
              <Link
                href="/pyq"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
              >
                PYQ Library
              </Link>
            )}
            <Link
              href="/batches"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
            >
              Batches
            </Link>
            {flags.leaderboard_enabled !== false && (
              <Link
                href="/leaderboard"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
              >
                Leaderboard
              </Link>
            )}

            {isLoggedIn ? (
              <>
                <div className="my-1 h-px bg-slate-200" />
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold hover:bg-[#F8FAFC]"
                >
                  <UserAvatar src={avatarUrl} name={userName} size={24} />
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 font-semibold text-[#FF6B00] hover:bg-orange-50"
                >
                  Dashboard
                </Link>
                <Link
                  href="/analytics"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
                >
                  Analytics
                </Link>
                <Link
                  href="/bookmarks"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
                >
                  Bookmarks
                </Link>
                <Link
                  href="/mistakes"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
                >
                  Mistake Notebook
                </Link>
                {flags.referral_enabled !== false && (
                  <Link
                    href="/refer"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[#F8FAFC]"
                  >
                    Refer &amp; Earn
                  </Link>
                )}
                {isStaff && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-orange-50 px-3 py-2 font-semibold text-[#FF6B00]"
                  >
                    {role === 'admin' ? 'Admin Panel' : 'Teacher Panel'}
                  </Link>
                )}
                <div className="pt-2">
                  <SignOutButton />
                </div>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-center text-xs font-semibold text-[#0E1324]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full bg-[#FF6B00] px-4 py-2 text-center text-xs font-semibold text-white"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
