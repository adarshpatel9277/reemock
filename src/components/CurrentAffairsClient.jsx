'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, ExternalLink, Newspaper } from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

const PERIOD_TABS = [
  { id: 'all', label: 'All Digests' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

const CATEGORY_PILLS = [
  'All',
  'National',
  'Economy',
  'Polity',
  'Science & Tech',
  'Sports',
  'State',
];

function safeExternalUrl(url) {
  const raw = String(url || '').trim();
  return /^https?:\/\//i.test(raw) ? raw : '';
}

function parseBullets(summary) {
  return String(summary || '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export default function CurrentAffairsClient({ items = [] }) {
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDate, setSelectedDate] = useState('all');

  const availableDates = useMemo(() => {
    const set = new Set(
      items
        .map((it) => String(it.published_date || '').slice(0, 10))
        .filter(Boolean)
    );
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const period = String(item.period_type || 'daily').toLowerCase();
      if (selectedPeriod !== 'all' && period !== selectedPeriod) {
        return false;
      }
      const cat = item.category || 'National';
      if (selectedCategory !== 'All' && cat !== selectedCategory) {
        return false;
      }
      const dateStr = String(item.published_date || '').slice(0, 10);
      if (selectedDate !== 'all' && dateStr !== selectedDate) {
        return false;
      }
      return true;
    });
  }, [items, selectedPeriod, selectedCategory, selectedDate]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
            <Newspaper className="h-3.5 w-3.5" />
            Daily Exam Digest
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Daily Current Affairs Capsule
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Concise, high-yield exam takeaways curated daily for SSC, Banking,
            UPSC, and State PCS aspirants.
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Filter by Date
          </label>
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          >
            <option value="all">All Published Dates</option>
            {availableDates.map((d) => (
              <option key={d} value={d}>
                {new Date(d).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Digest Period Tabs + Category Filter Pills */}
      <div className="space-y-3">
        <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xs">
          {PERIOD_TABS.map((tab) => {
            const active = selectedPeriod === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedPeriod(tab.id)}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {CATEGORY_PILLS.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-xs'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-slate-300 hover:text-[#0E1324]'
              }`}
            >
              {cat}
            </button>
          );
        })}
        </div>
      </div>

      {/* Editorial Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredItems.map((item) => {
            const bullets = parseBullets(item.summary);
            const dateLabel = item.published_date
              ? new Date(item.published_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Today';
            const eventDateLabel = item.event_date
              ? new Date(item.event_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            const sourceLink = safeExternalUrl(item.source_url);
            const periodLabel = String(item.period_type || 'daily').toUpperCase();

            return (
              <article
                key={item.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                        {item.category || 'National'}
                      </span>
                      <span className="rounded-full bg-[#F3F8FF] px-2.5 py-1 text-[10px] font-bold text-[#0E1324]">
                        {periodLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {dateLabel}
                      </span>
                      {eventDateLabel && eventDateLabel !== dateLabel && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Event: {eventDateLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold leading-snug text-[#0E1324]">
                    {item.title || item.headline}
                  </h2>

                  {bullets.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
                      {bullets.map((line, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-600"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6B00]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {(item.linked_mock_id || sourceLink) && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    {item.linked_mock_id ? (
                      <Link
                        href={`/test/${item.linked_mock_id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#FF6B00]"
                      >
                        <span>Take Related Quiz</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <span />
                    )}
                    {sourceLink && (
                      <a
                        href={sourceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#FF6B00]"
                      >
                        <span>Official Source</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center shadow-sm">
          <EmptyStateGraphic className="mx-auto h-32 w-44" />
          <p className="mt-3 text-base font-extrabold text-[#0E1324]">
            No Current Affairs Found for This Filter
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try switching back to All Categories or explore today&apos;s Daily
            Free Quiz.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {selectedPeriod !== 'all' ||
            selectedCategory !== 'All' ||
            selectedDate !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedPeriod('all');
                  setSelectedCategory('All');
                  setSelectedDate('all');
                }}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
              >
                Reset Filters
              </button>
            ) : null}
            <Link
              href="/daily-quiz"
              className="rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Attempt Daily Quiz
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
