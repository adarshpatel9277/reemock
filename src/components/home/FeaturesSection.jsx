'use client';

import { BarChart3, ShieldCheck, Trophy, Zap } from 'lucide-react';

const FEATURES = [
  {
    key: 'pattern',
    Icon: Zap,
    iconWrap: 'bg-blue-50 text-blue-600',
    title: 'Real Exam Pattern',
    sub: 'Just like the actual exam',
  },
  {
    key: 'analysis',
    Icon: BarChart3,
    iconWrap: 'bg-emerald-50 text-emerald-600',
    title: 'Detailed Analysis',
    sub: 'Track your performance',
  },
  {
    key: 'leaderboard',
    Icon: Trophy,
    iconWrap: 'bg-amber-50 text-[#F36B21]',
    title: 'Leaderboard',
    sub: 'Compete & Rank',
  },
  {
    key: 'security',
    Icon: ShieldCheck,
    iconWrap: 'bg-indigo-50 text-indigo-600',
    title: 'Secure & Reliable',
    sub: 'Your data is safe',
  },
];

export default function FeaturesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-1 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/70 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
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
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500">{item.sub}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
