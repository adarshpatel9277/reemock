'use client';

import { useState } from 'react';
import { DEFAULT_AVATAR, resolveAvatarSrc } from '@/lib/avatarPresets';

/* eslint-disable @next/next/no-img-element */
export default function UserAvatar({
  src = '',
  name = '',
  size = 32,
  className = '',
}) {
  const [failedSrc, setFailedSrc] = useState('');

  const pxSize =
    typeof size === 'number'
      ? size
      : size === 'sm'
        ? 28
        : size === 'lg'
          ? 56
          : size === 'xl'
            ? 84
            : 36;

  const cleanName = String(name || 'ReeMock').trim();
  const initials =
    cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join('') || 'RM';

  const resolvedSrc = resolveAvatarSrc(src);
  const effectiveSrc = failedSrc === resolvedSrc ? DEFAULT_AVATAR : resolvedSrc;
  const bothFailed = failedSrc === DEFAULT_AVATAR;

  if (!bothFailed) {
    return (
      <span
        style={{ width: pxSize, height: pxSize }}
        className={`inline-flex shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${className}`}
      >
        <img
          src={effectiveSrc}
          alt={cleanName}
          onError={() => setFailedSrc(effectiveSrc)}
          className="h-full w-full rounded-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      style={{
        width: pxSize,
        height: pxSize,
        backgroundColor: 'var(--brand-primary, #0E1324)',
        fontSize: Math.max(10, Math.round(pxSize * 0.36)),
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-[#FF6B00]/25 ${className}`}
    >
      {initials}
    </span>
  );
}
