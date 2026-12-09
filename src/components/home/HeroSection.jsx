'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Play,
  X,
} from 'lucide-react';
import { useSiteLang } from '@/components/SiteLangProvider';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import HeroExamGraphic from '@/components/graphics/HeroExamGraphic';

const DEMO_QUESTION = {
  en: {
    question: 'If 25% of a number is 75, what is 40% of that number?',
    options: ['100', '120', '140', '150'],
    explanation: '25% = 75 -> 100% = 300 -> 40% of 300 = 120.',
  },
  hi: {
    question: 'यदि किसी संख्या का 25% मान 75 है, तो उस संख्या का 40% क्या होगा?',
    options: ['100', '120', '140', '150'],
    explanation: '25% = 75 -> संख्या = 300 -> 300 का 40% = 120।',
  },
};

export default function HeroSection() {
  const lang = useSiteLang();
  const settings = useSiteSettings();
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoLang, setDemoLang] = useState('en');
  const [selectedOpt, setSelectedOpt] = useState(null);

  const isHi = lang === 'hi';
  const activeDemo = DEMO_QUESTION[demoLang];
  const heroTitle = settings.hero_title || 'Your Exam. Your Preparation.';
  const dotParts = heroTitle.split('.').map((s) => s.trim()).filter(Boolean);

  return (
    <section className="relative bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pb-12 lg:pt-12">
        {/* Left Copy */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-[#FFF4EC] px-3.5 py-1.5 text-xs font-semibold text-[#0E1324]">
            <Flame className="h-3.5 w-3.5 fill-[#FF6B00] text-[#FF6B00]" />
            <span>
              {isHi
                ? 'शोर शराबा नहीं। सिर्फ सटीक अभ्यास।'
                : settings.hero_badge || 'Zero Noise. Pure Practice.'}
            </span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0E1324] sm:text-5xl lg:text-[52px] lg:leading-[1.08]">
            {isHi ? (
              <>
                <span className="block">आपकी परीक्षा।</span>
                <span className="block">
                  आपकी{' '}
                  <span style={{ color: 'var(--brand-accent, #FF6B00)' }}>
                    तैयारी।
                  </span>
                </span>
              </>
            ) : dotParts.length === 2 ? (
              <>
                <span className="block">{dotParts[0]}.</span>
                <span className="block">
                  {dotParts[1].includes(' ') ? (
                    <>
                      {dotParts[1].slice(0, dotParts[1].lastIndexOf(' ') + 1)}
                      <span style={{ color: 'var(--brand-accent, #FF6B00)' }}>
                        {dotParts[1].slice(dotParts[1].lastIndexOf(' ') + 1)}.
                      </span>
                    </>
                  ) : (
                    <span style={{ color: 'var(--brand-accent, #FF6B00)' }}>
                      {dotParts[1]}.
                    </span>
                  )}
                </span>
              </>
            ) : (
              heroTitle
            )}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {isHi
              ? 'स्मार्ट तरीके से अभ्यास करें, बेहतर तैयारी करें और आत्मविश्वास के साथ परीक्षा दें।'
              : settings.hero_subtitle ||
                'Practice smarter. Prepare better. Perform with confidence.'}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              href={settings.hero_cta_link || '/mocks'}
              style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:opacity-95"
            >
              <span>
                {isHi
                  ? 'मॉक टेस्ट देखें'
                  : settings.hero_cta_text || 'Explore Mock Tests'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setDemoLang(lang);
                setSelectedOpt(null);
                setDemoOpen(true);
              }}
              className="inline-flex items-center gap-2.5 rounded-full px-3 py-2 text-sm font-semibold text-[#0E1324] transition hover:bg-[#F8FAFC]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-[#F8FAFC] text-[#0E1324]">
                <Play className="h-3.5 w-3.5 fill-[#0E1324]" />
              </span>
              <span>{isHi ? 'डेमो देखें' : 'Watch Demo'}</span>
            </button>
          </div>
        </div>

        {/* Right Pure-Code Protected Hero Illustration */}
        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <HeroExamGraphic />
        </div>
      </div>

      {/* Interactive CBT Demo Modal */}
      {demoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => setDemoOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                  {settings.site_name || 'ReeMock'} Interactive Demo
                </p>
                <h2 className="text-lg font-bold text-[#0E1324]">
                  Bilingual CBT Exam Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label="Close demo"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-600">
                Quantitative Aptitude • Q1
              </span>
              <div className="inline-flex rounded-full border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setDemoLang('en')}
                  className={`rounded-full px-2.5 py-1 ${
                    demoLang === 'en'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setDemoLang('hi')}
                  className={`rounded-full px-2.5 py-1 ${
                    demoLang === 'hi'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <p className="mt-4 text-sm font-semibold text-[#0E1324]">
              {activeDemo.question}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {activeDemo.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === 1;
                let btnStyle =
                  'border-slate-200 bg-white text-[#0E1324] hover:border-[#FF6B00]';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    btnStyle =
                      'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                  } else if (isSelected) {
                    btnStyle = 'border-rose-400 bg-rose-50 text-rose-900';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOpt(idx)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${btnStyle}`}
                  >
                    <span className="mr-2 font-bold text-slate-400">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{activeDemo.explanation}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
              >
                Close
              </button>
              <Link
                href="/mocks"
                style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <span>Open Full Mock Tests</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
