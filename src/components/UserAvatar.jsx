'use client';

import { useState } from 'react';

/* eslint-disable @next/next/no-img-element */
export default function UserAvatar({
  src = '',
  name = '',
  size = 32,
  className = '',
}) {
  const [failedSrc, setFailedSrc] = useState('');

  const cleanName = String(name || 'ReeMock').trim();
  const initials =
    cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join('') || 'RM';

  const trimmedSrc = typeof src === 'string' ? src.trim() : '';
  const isValidSrc =
    trimmedSrc.length > 0 &&
    (/^https?:\/\//i.test(trimmedSrc) || trimmedSrc.startsWith('/'));

  const imgError = failedSrc === trimmedSrc;

  if (isValidSrc && !imgError) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${className}`}
      >
        <img
          src={trimmedSrc}
          alt={cleanName}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(trimmedSrc)}
          className="h-full w-full rounded-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      style={{
        width: size,
        height: size,
        backgroundColor: 'var(--brand-primary, #0E1324)',
        fontSize: Math.max(10, Math.round(size * 0.36)),
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-[#FF6B00]/25 ${className}`}
    >
      {initials}
    </span>
  );
}
