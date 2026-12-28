import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  LayoutGrid,
  MessageCircleQuestion,
} from 'lucide-react';
import Navbar from '@/components/Navbar';

export const metadata = {
  title: 'Page Not Found (404) | ReeMock',
  description: 'The page you are looking for could not be found on ReeMock.',
};

const NEXT_CARDS = [
  {
    href: '/exams',
    title: 'Latest Mocks',
    desc: 'Practice newly added tests',
    Icon: ClipboardCheck,
  },
  {
    href: '/pyq',
    title: 'PYQ Papers',
    desc: "Solve previous years' questions",
    Icon: BookOpen,
  },
  {
    href: '/exams',
    title: 'Exam Explorer',
    desc: 'Browse categories & target exams',
    Icon: LayoutGrid,
  },
  {
    href: '/contact',
    title: 'Help & Support',
    desc: 'Report an issue or contact us',
    Icon: MessageCircleQuestion,
  },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBFBFB] text-[#111827]">
      <Navbar />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-6 sm:py-16">
        {/* Subtle floating background doodles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mx-auto max-w-5xl"
        >
          {/* Faint dotted clock (top-left) */}
          <svg
            viewBox="0 0 80 80"
            fill="none"
            className="absolute left-4 top-8 hidden h-20 w-20 text-[#E5E7EB] sm:block md:left-10 md:top-12"
          >
            <circle
              cx="40"
              cy="40"
              r="30"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 5"
            />
            <circle cx="40" cy="40" r="22" fill="#F3F4F6" fillOpacity="0.6" />
            <path
              d="M40 24v16l11 7"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Small document outline (top-right) */}
          <svg
            viewBox="0 0 72 88"
            fill="none"
            className="absolute right-6 top-10 hidden h-20 w-16 rotate-6 text-[#E5E7EB] sm:block md:right-14"
          >
            <rect
              x="8"
              y="8"
              width="56"
              height="72"
              rx="4"
              fill="#F3F4F6"
              fillOpacity="0.65"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M20 26h32M20 38h32M20 50h22M20 62h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* Tiny line graph symbol (mid-left) */}
          <svg
            viewBox="0 0 96 64"
            fill="none"
            className="absolute bottom-36 left-6 hidden h-14 w-20 -rotate-3 text-[#E5E7EB] md:block"
          >
            <path
              d="M8 54h80M12 50l18-16 18 10 22-24 14 8"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="30" cy="34" r="3" fill="#F3F4F6" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="48" cy="44" r="3" fill="#F3F4F6" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="70" cy="20" r="3" fill="#F3F4F6" stroke="currentColor" strokeWidth="1.8" />
          </svg>

          {/* Second faint document outline (mid-right) */}
          <svg
            viewBox="0 0 64 76"
            fill="none"
            className="absolute bottom-40 right-8 hidden h-16 w-14 -rotate-6 text-[#E5E7EB] lg:block"
          >
            <rect
              x="8"
              y="8"
              width="48"
              height="60"
              rx="3"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="3 4"
            />
            <path
              d="M18 26h28M18 38h20M18 50h24"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Central 404 Artwork + Copy + CTAs */}
        <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
          <div className="relative inline-flex items-center justify-center px-6 py-4">
            {/* Subtle orange decorative sparks */}
            <svg
              viewBox="0 0 40 40"
              fill="none"
              aria-hidden="true"
              className="absolute left-0 top-1 h-7 w-7 text-[#FF6B00]"
            >
              <path
                d="M10 24L4 12M22 14L20 4M30 22L36 16"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <svg
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="absolute bottom-2 right-0 h-6 w-6 text-[#FF6B00]/80"
            >
              <path
                d="M8 22l10-8M18 28l10-6"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>

            {/* Huge 404 Text */}
            <span className="relative select-none text-7xl font-extrabold tracking-tight text-[#111827] md:text-8xl">
              404
            </span>

            {/* Overlayed EdTech Clipboard + Pencil + Question Sticker */}
            <svg
              viewBox="0 0 112 96"
              fill="none"
              aria-hidden="true"
              className="absolute -right-8 -top-3 h-20 w-24 sm:-right-11 sm:-top-4 sm:h-24 sm:w-28"
            >
              {/* Clipboard */}
              <g transform="rotate(8 54 50)">
                <rect
                  x="26"
                  y="18"
                  width="50"
                  height="64"
                  rx="4"
                  fill="#FFFFFF"
                  stroke="#111827"
                  strokeWidth="2.6"
                />
                <rect
                  x="41"
                  y="12"
                  width="20"
                  height="10"
                  rx="2"
                  fill="#F3F4F6"
                  stroke="#111827"
                  strokeWidth="2.2"
                />
                <path
                  d="M35 38l4 4 8-8"
                  stroke="#FF6B00"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M53 38h14" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />
                <path
                  d="M35 53l4 4 8-8"
                  stroke="#10B981"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M53 53h14" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M35 68h32" stroke="#D1D5DB" strokeWidth="2.4" strokeLinecap="round" />
              </g>

              {/* Pencil with orange tip/eraser */}
              <g transform="rotate(-32 76 62)">
                <rect
                  x="58"
                  y="42"
                  width="10"
                  height="38"
                  rx="1.5"
                  fill="#FFFFFF"
                  stroke="#111827"
                  strokeWidth="2.2"
                />
                <rect
                  x="58"
                  y="36"
                  width="10"
                  height="6"
                  rx="1"
                  fill="#FF6B00"
                  stroke="#111827"
                  strokeWidth="2"
                />
                <path
                  d="M58 80l5 10 5-10z"
                  fill="#FDE68A"
                  stroke="#111827"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path d="M61.5 87l1.5 3 1.5-3z" fill="#FF6B00" />
              </g>

              {/* Small orange question mark sticker */}
              <g transform="translate(8, 2) rotate(-10 15 15)">
                <rect
                  x="2"
                  y="2"
                  width="26"
                  height="26"
                  rx="4"
                  fill="#FF6B00"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x="15"
                  y="21"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="17"
                  fontWeight="800"
                  fontFamily="system-ui, sans-serif"
                >
                  ?
                </text>
              </g>
            </svg>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#111827] md:text-3xl">
            Oops! Page Not Found
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#4B5563] md:text-base">
            Even toppers take a wrong turn sometimes! The page you&apos;re looking
            for might have been moved, renamed, or doesn&apos;t exist.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-sm bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
            >
              <span>Back to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/exams"
              prefetch={false}
              className="inline-flex items-center justify-center rounded-sm border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Explore Mock Tests
            </Link>
          </div>
        </div>

        {/* Where to go next? 4-Card Grid */}
        <section className="relative z-10 mx-auto mt-14 w-full max-w-4xl">
          <h2 className="mb-4 text-left text-base font-bold text-[#111827]">
            Where to go next?
          </h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {NEXT_CARDS.map((card) => {
              const Icon = card.Icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  prefetch={false}
                  className="group flex items-start gap-3 rounded-sm border border-[#E5E7EB] bg-white p-4 transition hover:border-[#FF6B00]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#F3F4F6] bg-[#FBFBFB] text-[#111827] transition group-hover:border-[#FF6B00]/30 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111827] group-hover:text-[#FF6B00]">
                      {card.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#4B5563]">
                      {card.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white px-4 py-4 text-center text-xs text-[#4B5563]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>© 2026 ReeMock</span>
          <span aria-hidden="true">•</span>
          <Link href="/privacy" prefetch={false} className="hover:text-[#111827] hover:underline">
            Privacy Policy
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/terms" prefetch={false} className="hover:text-[#111827] hover:underline">
            Terms of Service
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/" prefetch={false} className="font-medium text-[#111827] hover:text-[#FF6B00]">
            reemock.site
          </Link>
        </div>
      </footer>
    </div>
  );
}
