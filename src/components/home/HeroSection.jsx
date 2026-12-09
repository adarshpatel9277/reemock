'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Play,
  X,
} from 'lucide-react';
import { useSiteLang } from '@/components/SiteLangProvider';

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
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoLang, setDemoLang] = useState('en');
  const [selectedOpt, setSelectedOpt] = useState(null);

  const isHi = lang === 'hi';
  const activeDemo = DEMO_QUESTION[demoLang];

  return (
    <section className="relative bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pb-12 lg:pt-12">
        {/* Left Copy */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-[#FFF4EC] px-3.5 py-1.5 text-xs font-semibold text-[#101827]">
            <Flame className="h-3.5 w-3.5 fill-[#F36B21] text-[#F36B21]" />
            <span>
              {isHi
                ? 'शोर शराबा नहीं। सिर्फ सटीक अभ्यास।'
                : 'Zero Noise. Pure Practice.'}
            </span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#101827] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
            {isHi ? (
              <>
                <span className="block">आपकी परीक्षा।</span>
                <span className="block">
                  आपकी <span className="text-[#F36B21]">तैयारी।</span>
                </span>
              </>
            ) : (
              <>
                <span className="block">Your Exam.</span>
                <span className="block">
                  Your <span className="text-[#F36B21]">Preparation.</span>
                </span>
              </>
            )}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {isHi
              ? 'स्मार्ट तरीके से अभ्यास करें, बेहतर तैयारी करें और आत्मविश्वास के साथ परीक्षा दें।'
              : 'Practice smarter. Prepare better. Perform with confidence.'}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              href="/mocks"
              className="inline-flex items-center gap-2 rounded-full bg-[#F36B21] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:bg-[#dc5b17]"
            >
              <span>{isHi ? 'मॉक टेस्ट देखें' : 'Explore Mock Tests'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setDemoLang(lang);
                setSelectedOpt(null);
                setDemoOpen(true);
              }}
              className="inline-flex items-center gap-2.5 rounded-full px-3 py-2 text-sm font-semibold text-[#101827] transition hover:bg-[#F5F7FA]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-[#F5F7FA] text-[#101827]">
                <Play className="h-3.5 w-3.5 fill-[#101827]" />
              </span>
              <span>{isHi ? 'डेमो देखें' : 'Watch Demo'}</span>
            </button>
          </div>
        </div>

        {/* Right Illustration (lightweight & compact per spec) */}
        <div className="lg:col-span-5">
          <div className="mx-auto max-w-[270px] rounded-3xl bg-[#F5F7FA] p-4 sm:max-w-[330px] lg:max-w-[360px]">
            <Image
              src="/images/hero-illustration.png"
              alt="ReeMock mock test checklist, graduation cap, books, and exam timer"
              width={620}
              height={496}
              priority
              className="h-auto w-full object-contain"
            />
          </div>
        </div>
      </div>

      {/* Interactive CBT Demo Modal */}
      {demoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/60 p-4 backdrop-blur-xs"
          onClick={() => setDemoOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F36B21]">
                  ReeMock Interactive Demo
                </p>
                <h2 className="text-lg font-bold text-[#101827]">
                  Bilingual CBT Exam Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label="Close demo"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F5F7FA] hover:text-[#101827]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#F5F7FA] px-2.5 py-1 text-xs font-semibold text-slate-600">
                Quantitative Aptitude • Q1
              </span>
              <div className="inline-flex rounded-full border border-slate-200 bg-[#F5F7FA] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setDemoLang('en')}
                  className={`rounded-full px-2.5 py-1 ${
                    demoLang === 'en'
                      ? 'bg-[#101827] text-white'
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
                      ? 'bg-[#101827] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <p className="mt-4 text-sm font-semibold text-[#101827]">
              {activeDemo.question}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {activeDemo.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === 1;
                let btnStyle =
                  'border-slate-200 bg-white text-[#101827] hover:border-[#F36B21]';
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
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F5F7FA]"
              >
                Close
              </button>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F36B21] px-5 py-2 text-xs font-semibold text-white hover:bg-[#dc5b17]"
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
