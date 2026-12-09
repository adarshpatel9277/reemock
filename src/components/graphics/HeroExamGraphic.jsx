'use client';

import ProtectedGraphic from '@/components/graphics/ProtectedGraphic';

export default function HeroExamGraphic({ className = '' }) {
  return (
    <ProtectedGraphic className={`w-full max-w-[390px] ${className}`}>
      <div className="relative mx-auto w-full">
        <div className="animate-auth-enter">
          <div className="animate-float-slow">
            <svg
              viewBox="0 0 420 340"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full drop-shadow-sm"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="heMistBg" x1="20" y1="20" x2="390" y2="320" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EFF6FF" />
                  <stop offset="100%" stopColor="#F8FAFC" />
                </linearGradient>
              </defs>

              {/* Soft Background Shape */}
              <rect x="18" y="24" width="384" height="292" rx="32" fill="url(#heMistBg)" />

              {/* Layered Floating CBT Card */}
              <rect x="44" y="46" width="332" height="236" rx="22" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />

              {/* Top CBT Bar */}
              <rect x="44" y="46" width="332" height="44" rx="22" fill="#0E1324" />
              <rect x="44" y="70" width="332" height="20" fill="#0E1324" />
              <circle cx="68" cy="68" r="5" fill="#FF6B00" />
              <circle cx="84" cy="68" r="5" fill="#3B82F6" />
              <rect x="102" y="63" width="88" height="10" rx="5" fill="#334155" />

              {/* Live Timer Pill inside SVG */}
              <rect x="266" y="57" width="94" height="22" rx="11" fill="#FF6B00" />
              <circle cx="280" cy="68" r="5" fill="#FFFFFF" fillOpacity="0.9" />
              <rect x="291" y="65" width="56" height="6" rx="3" fill="#FFFFFF" />

              {/* Left Question & Options */}
              <rect x="64" y="108" width="174" height="10" rx="5" fill="#0E1324" fillOpacity="0.85" />
              <rect x="64" y="124" width="136" height="8" rx="4" fill="#CBD5E1" />

              {/* Option A */}
              <rect x="64" y="146" width="176" height="26" rx="8" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="80" cy="159" r="6" fill="#CBD5E1" />
              <rect x="94" y="155" width="90" height="7" rx="3.5" fill="#94A3B8" />

              {/* Option B (Active Correct Orange/Emerald Highlight) */}
              <rect x="64" y="180" width="176" height="28" rx="8" fill="#FFF7ED" stroke="#FF6B00" strokeWidth="1.75" />
              <circle cx="80" cy="194" r="7" fill="#FF6B00" />
              <path
                d="M76.5 194L79 196.5L83.5 191.5"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-tick-draw"
              />
              <rect x="94" y="190" width="104" height="7.5" rx="3.75" fill="#0E1324" />

              {/* Option C */}
              <rect x="64" y="216" width="176" height="26" rx="8" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="80" cy="229" r="6" fill="#CBD5E1" />
              <rect x="94" y="225" width="76" height="7" rx="3.5" fill="#94A3B8" />

              {/* Right Question Palette Grid */}
              <rect x="256" y="108" width="102" height="134" rx="14" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
              <rect x="268" y="120" width="56" height="7" rx="3.5" fill="#0E1324" />

              {/* Palette Tiles Row 1 */}
              <rect x="268" y="138" width="22" height="22" rx="6" fill="#10B981" />
              <rect x="296" y="138" width="22" height="22" rx="6" fill="#10B981" />
              <rect x="324" y="138" width="22" height="22" rx="6" fill="#FF6B00" />
              {/* Palette Tiles Row 2 */}
              <rect x="268" y="166" width="22" height="22" rx="6" fill="#3B82F6" />
              <rect x="296" y="166" width="22" height="22" rx="6" fill="#10B981" />
              <rect x="324" y="166" width="22" height="22" rx="6" fill="#E2E8F0" />
              {/* Palette Tiles Row 3 */}
              <rect x="268" y="194" width="22" height="22" rx="6" fill="#E2E8F0" />
              <rect x="296" y="194" width="22" height="22" rx="6" fill="#E2E8F0" />
              <rect x="324" y="194" width="22" height="22" rx="6" fill="#E2E8F0" />

              {/* Bottom Accuracy Bar Strip */}
              <rect x="64" y="254" width="294" height="16" rx="8" fill="#F1F5F9" />
              <rect x="64" y="254" width="224" height="16" rx="8" fill="#FF6B00" className="animate-soft-pulse" />
            </svg>
          </div>
        </div>

        {/* Floating Live Metrics Pills */}
        <div
          style={{ animationDelay: '0.25s' }}
          className="animate-pill-pop pointer-events-none absolute -right-2 top-3 hidden items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3 py-1 text-[11px] font-bold text-[#FF6B00] shadow-md sm:inline-flex"
        >
          <span>EN / हिंदी CBT</span>
        </div>

        <div
          style={{ animationDelay: '0.55s' }}
          className="animate-pill-pop pointer-events-none absolute -bottom-2 left-4 hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-md sm:inline-flex"
        >
          <span>✓ Accuracy Tracked</span>
        </div>
      </div>
    </ProtectedGraphic>
  );
}
