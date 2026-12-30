'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAccess } from '@/components/AccessProvider';

export default function GatedStartButton({
  href,
  requiredPassKey = null,
  targetTitle = '',
  className = '',
  style,
  children,
}) {
  const { checkAndNavigate } = useAccess();
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  function handleClick(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (navigating) return;
    const outcome = checkAndNavigate({ requiredPassKey, targetTitle, href });
    if (outcome === 'navigated') {
      setNavigating(true);
      window.setTimeout(() => setNavigating(false), 5000);
    }
  }

  return (
    <Link
      href={href}
      prefetch={false}
      onClick={handleClick}
      aria-busy={navigating}
      aria-disabled={navigating}
      style={style}
      className={`${className} ${navigating ? 'pointer-events-none opacity-80' : ''}`}
    >
      {navigating ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Loading...</span>
        </>
      ) : (
        children
      )}
    </Link>
  );
}
