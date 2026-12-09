'use client';

import ProtectedGraphic from '@/components/graphics/ProtectedGraphic';

export default function EmptyStateGraphic({ className = '' }) {
  return (
    <ProtectedGraphic className={`mx-auto w-36 ${className}`}>
      <svg
        viewBox="0 0 180 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full"
        aria-hidden="true"
      >
        <ellipse cx="90" cy="122" rx="62" ry="10" fill="#EFF6FF" />
        <rect x="44" y="24" width="84" height="94" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
        <rect x="64" y="16" width="44" height="14" rx="6" fill="#0E1324" />
        <rect x="60" y="46" width="52" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="60" y="62" width="42" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="60" y="78" width="32" height="7" rx="3.5" fill="#E2E8F0" />
        {/* Accent Badge + Search Loupe */}
        <circle cx="122" cy="88" r="22" fill="#FFF7ED" stroke="#FF6B00" strokeWidth="2.5" />
        <circle cx="120" cy="86" r="8" stroke="#0E1324" strokeWidth="2.5" />
        <path d="M126 92L133 99" stroke="#FF6B00" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </ProtectedGraphic>
  );
}
