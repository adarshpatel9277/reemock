'use client';

import ProtectedGraphic from '@/components/graphics/ProtectedGraphic';

export default function AuthScholarGraphic({ className = '' }) {
  return (
    <ProtectedGraphic className={`w-full max-w-[340px] ${className}`}>
      <div className="relative mx-auto w-full pt-2">
        <div className="animate-auth-enter">
          <div className="animate-float-slow">
            <svg
              viewBox="0 0 380 330"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full drop-shadow-sm"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="asBgGlow" x1="30" y1="30" x2="340" y2="300" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0.25" />
                </linearGradient>
                <linearGradient id="asNavyBoard" x1="130" y1="90" x2="290" y2="300" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#0E1324" />
                </linearGradient>
                <linearGradient id="asOrangeGrad" x1="30" y1="190" x2="155" y2="235" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FF8533" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
              </defs>

              {/* Soft ambient backdrop */}
              <ellipse cx="195" cy="185" rx="165" ry="125" fill="url(#asBgGlow)" />
              <ellipse cx="195" cy="296" rx="135" ry="14" fill="#CBD5E1" fillOpacity="0.45" />

              {/* Stacked 3D Books (Left) */}
              {/* Bottom Light-Blue Book */}
              <rect x="28" y="246" width="140" height="36" rx="10" fill="#60A5FA" />
              <rect x="36" y="253" width="124" height="22" rx="6" fill="#F8FAFC" />
              <line x1="56" y1="260" x2="142" y2="260" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="56" y1="268" x2="132" y2="268" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />

              {/* Middle Saffron Orange Book */}
              <rect x="38" y="208" width="136" height="36" rx="10" fill="url(#asOrangeGrad)" />
              <rect x="48" y="216" width="118" height="20" rx="5" fill="#FFF7ED" />
              <rect x="38" y="208" width="18" height="36" rx="7" fill="#C2410C" />

              {/* Top Midnight Navy Book */}
              <rect x="34" y="168" width="144" height="38" rx="11" fill="#0E1324" />
              <rect x="46" y="177" width="124" height="20" rx="5" fill="#F1F5F9" />
              <rect x="34" y="168" width="22" height="38" rx="8" fill="#1E293B" />

              {/* 3D Clipboard */}
              <g transform="rotate(-3 220 190)">
                <rect x="142" y="96" width="154" height="196" rx="20" fill="url(#asNavyBoard)" />
                <rect x="155" y="114" width="128" height="162" rx="12" fill="#FFFFFF" />
                {/* Clipboard Silver Clip */}
                <rect x="190" y="84" width="58" height="28" rx="10" fill="#CBD5E1" />
                <rect x="200" y="90" width="38" height="10" rx="5" fill="#94A3B8" />

                {/* Checklist Row 1 */}
                <rect x="172" y="136" width="24" height="24" rx="7" fill="#2563EB" />
                <path
                  d="M178 148L183 153L191 143"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-tick-draw"
                  style={{ animationDelay: '0.25s' }}
                />
                <rect x="206" y="140" width="60" height="7" rx="3.5" fill="#CBD5E1" />
                <rect x="206" y="152" width="38" height="5.5" rx="2.75" fill="#E2E8F0" />

                {/* Checklist Row 2 */}
                <rect x="172" y="176" width="24" height="24" rx="7" fill="#2563EB" />
                <path
                  d="M178 188L183 193L191 183"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-tick-draw"
                  style={{ animationDelay: '0.55s' }}
                />
                <rect x="206" y="180" width="62" height="7" rx="3.5" fill="#CBD5E1" />
                <rect x="206" y="192" width="44" height="5.5" rx="2.75" fill="#E2E8F0" />

                {/* Checklist Row 3 */}
                <rect x="172" y="216" width="24" height="24" rx="7" fill="#FF6B00" />
                <path
                  d="M178 228L183 233L191 223"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-tick-draw"
                  style={{ animationDelay: '0.85s' }}
                />
                <rect x="206" y="220" width="54" height="7" rx="3.5" fill="#CBD5E1" />
                <rect x="206" y="232" width="48" height="5.5" rx="2.75" fill="#E2E8F0" />
              </g>

              {/* Graduation Scholar Cap resting on top */}
              <g transform="rotate(6 232 62)">
                <path d="M180 68V94C180 102 204 108 232 108C260 108 284 102 284 94V68H180Z" fill="#1E293B" />
                <path d="M232 24L312 58L232 92L152 58L232 24Z" fill="#0E1324" />
                <ellipse cx="232" cy="58" rx="8" ry="4" fill="#334155" />
                {/* Gold/Saffron Tassel */}
                <path d="M232 58L286 76V124" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="286" cy="126" r="6" fill="#F59E0B" />
                <path d="M281 130H291L294 148H278L281 130Z" fill="#FF6B00" />
              </g>

              {/* Analog Timer Accent (Bottom Right) */}
              <circle cx="316" cy="242" r="38" fill="#0E1324" />
              <circle cx="316" cy="242" r="29" fill="#FFFFFF" />
              <circle cx="316" cy="242" r="3.5" fill="#FF6B00" />
              <path d="M316 225V242L329 249" stroke="#0E1324" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

              {/* Saffron Sparkle Dashes */}
              <rect x="330" y="64" width="6" height="22" rx="3" transform="rotate(24 330 64)" fill="#FF6B00" />
              <rect x="348" y="80" width="6" height="20" rx="3" transform="rotate(48 348 80)" fill="#FF6B00" />
              <rect x="356" y="104" width="6" height="18" rx="3" transform="rotate(75 356 104)" fill="#FB923C" />
            </svg>
          </div>
        </div>

        {/* 3 Opening Mock Test Micro-Animation Pills */}
        <div
          style={{ animationDelay: '0.2s' }}
          className="animate-pill-pop pointer-events-none absolute -right-2 top-3 hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/95 px-3 py-1 text-[11px] font-bold text-[#C2410C] shadow-sm sm:inline-flex"
        >
          <span>⏱ 14:32 Live Timer</span>
        </div>

        <div
          style={{ animationDelay: '0.5s' }}
          className="animate-pill-pop pointer-events-none absolute -left-3 top-1/2 hidden -translate-y-1/2 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-sm sm:inline-flex"
        >
          <span>✓ Q.14 Answered</span>
        </div>

        <div
          style={{ animationDelay: '0.8s' }}
          className="animate-pill-pop pointer-events-none absolute -bottom-1 right-3 hidden items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/95 px-3 py-1 text-[11px] font-bold text-blue-700 shadow-sm sm:inline-flex"
        >
          <span>EN / हिंदी Ready</span>
        </div>
      </div>
    </ProtectedGraphic>
  );
}
