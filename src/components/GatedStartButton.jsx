'use client';

import Link from 'next/link';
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

  function handleClick(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    checkAndNavigate({ requiredPassKey, targetTitle, href });
  }

  return (
    <Link
      href={href}
      prefetch={false}
      onClick={handleClick}
      style={style}
      className={className}
    >
      {children}
    </Link>
  );
}
