'use client';

/* eslint-disable @next/next/no-img-element */
export default function UserAvatar({
  src = '',
  name = '',
  size = 32,
  className = '',
}) {
  const cleanName = String(name || 'ReeMock').trim();
  const initials = cleanName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'RM';

  if (src) {
    return (
      <img
        src={src}
        alt={cleanName}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full border border-slate-200 object-cover ${className}`}
      />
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
