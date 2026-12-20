'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useSiteSettings } from '@/components/SiteSettingsContext';

export default function ReeMockLogo({
  href = '/',
  size = 'md',
  showText = true,
}) {
  const settings = useSiteSettings();
  const logoSrc = settings.logo_url || '/logo.png';
  const siteName = settings.site_name || 'ReeMock';

  const imgClass =
    size === 'sm'
      ? 'h-6 w-auto sm:h-7 shrink-0 select-none pointer-events-none object-contain'
      : 'h-8 w-auto shrink-0 select-none pointer-events-none object-contain';
  const textClass =
    size === 'sm'
      ? 'whitespace-nowrap text-base sm:text-lg font-extrabold tracking-tight text-[var(--brand-primary,#0E1324)]'
      : 'whitespace-nowrap text-xl font-extrabold tracking-tight text-[var(--brand-primary,#0E1324)]';

  const content = (
    <span className="inline-flex shrink-0 select-none items-center gap-1.5 whitespace-nowrap sm:gap-2">
      <img
        src={logoSrc}
        alt={siteName}
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        style={{ WebkitUserDrag: 'none' }}
        className={imgClass}
      />
      {showText && <span className={textClass}>{siteName}</span>}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center">
      {content}
    </Link>
  );
}
