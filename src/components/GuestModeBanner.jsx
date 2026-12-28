import Link from 'next/link';

export default function GuestModeBanner({ nextPath = '/speed-maths' }) {
  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : '/login';

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-xs text-slate-600 shadow-xs">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#FF6B00]"
          aria-hidden="true"
        />
        <span>
          <strong className="font-semibold text-[#0E1324]">
            Free Guest Mode
          </strong>{' '}
          &bull; Scores save locally in your browser.
        </span>
      </div>
      <Link
        href={loginHref}
        prefetch={false}
        className="whitespace-nowrap font-semibold text-[#FF6B00] transition hover:underline"
      >
        Sign In &rarr;
      </Link>
    </div>
  );
}
