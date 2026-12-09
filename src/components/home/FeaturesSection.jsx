'use client';

import { BarChart3, ShieldCheck, Trophy, Zap } from 'lucide-react';
import { useSiteLang } from '@/components/SiteLangProvider';

const FEATURES = [
  {
    key: 'pattern',
    Icon: Zap,
    iconWrap: 'bg-blue-50 text-blue-600',
    titleEn: 'Real Exam Pattern',
    subEn: 'Just like the actual exam',
    titleHi: 'असली परीक्षा पैटर्न',
    subHi: 'बिल्कुल परीक्षा हॉल जैसा अनुभव',
  },
  {
    key: 'analysis',
    Icon: BarChart3,
    iconWrap: 'bg-emerald-50 text-emerald-600',
    titleEn: 'Detailed Analysis',
    subEn: 'Track your performance',
    titleHi: 'विस्तृत विश्लेषण',
    subHi: 'सटीकता और कमज़ोर विषय देखें',
  },
  {
    key: 'leaderboard',
    Icon: Trophy,
    iconWrap: 'bg-amber-50 text-[#F36B21]',
    titleEn: 'Leaderboard',
    subEn: 'Compete & Rank',
    titleHi: 'लीडरबोर्ड',
    subHi: 'अखिल भारतीय रैंक तुलना करें',
  },
  {
    key: 'security',
    Icon: ShieldCheck,
    iconWrap: 'bg-indigo-50 text-indigo-600',
    titleEn: 'Secure & Reliable',
    subEn: 'Your data is safe',
    titleHi: 'सुरक्षित और विश्वसनीय',
    subHi: 'आपका डेटा पूरी तरह सुरक्षित',
  },
];

export default function FeaturesSection() {
  const lang = useSiteLang();
  const isHi = lang === 'hi';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 divide-y divide-slate-200/80 rounded-2xl bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {FEATURES.map((item) => {
          const Icon = item.Icon;
          return (
            <div key={item.key} className="flex items-center gap-3.5 px-4 py-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${item.iconWrap}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#101827]">
                  {isHi ? item.titleHi : item.titleEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isHi ? item.subHi : item.subEn}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
