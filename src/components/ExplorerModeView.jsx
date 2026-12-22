'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  Clock,
  FileText,
  Layers,
  Lock,
  Play,
  Search,
} from 'lucide-react';
import GatedStartButton from '@/components/GatedStartButton';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';
import { sortMocksNaturally } from '@/utils/inferTestSubject';

const CORE_YEARS = ['all', '2025', '2024', '2023', '2022', '2021'];

const TAB_ITEMS = [
  { id: 'mocks', label: 'Mock Tests' },
  { id: 'pyq', label: 'PYQ (Year-Wise)' },
  { id: 'subjects', label: 'Subjects' },
];

const GROUP_CONFIG = [
  { key: 'full', label: 'Full-Length Mocks', limit: 6 },
  { key: 'sectional', label: 'Sectional Tests', limit: 6 },
  { key: 'topic', label: 'Topic-Wise Tests', limit: 6 },
];

function normalizeTab(raw) {
  const v = String(raw || '').toLowerCase().trim();
  if (v === 'pyq' || v === 'subjects' || v === 'mocks') return v;
  return 'mocks';
}

function normalizeYear(raw) {
  const v = String(raw || '').trim();
  if (!v || v.toLowerCase() === 'all') return 'all';
  return /^\d{4}$/.test(v) ? v : 'all';
}

function buildQueryUrl(tab, year) {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  if (tab && tab !== 'mocks') url.searchParams.set('tab', tab);
  else url.searchParams.delete('tab');

  if (tab === 'pyq' && year && year !== 'all') url.searchParams.set('year', year);
  else url.searchParams.delete('year');

  return `${url.pathname}${url.search}${url.hash}`;
}

function formatTestTypeBadge(testType) {
  if (testType === 'full_mock') return 'Full Mock';
  if (testType === 'sectional') return 'Sectional';
  if (testType === 'topic') return 'Topic Test';
  return 'Practice Mock';
}

function buildTypeSubjectBadge(mock) {
  const typeLabel = formatTestTypeBadge(mock?.test_type);
  const subjLabel =
    mock?.test_type === 'sectional' || mock?.test_type === 'topic'
      ? mock?.canonicalSubject?.shortLabel || mock?.canonicalSubject?.label
      : null;
  return subjLabel ? `${typeLabel} • ${subjLabel}` : typeLabel;
}

function MockTestCard({ m, requiredPassKey, targetTitle }) {
  const hasLive = Number(m.questionCount || 0) > 0;
  const isFreeDemo = m?.is_free === true && m?.is_demo === true;
  return (
    <div
      className={`flex flex-col justify-between rounded-lg border bg-white p-5 shadow-xs transition ${
        hasLive
          ? 'border-[#FF6B00]/50 hover:border-[#FF6B00]'
          : 'border-[#E2E8F0] hover:border-[#0E1324]/40'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded bg-[#EEF2F6] px-2 py-0.5 text-[11px] font-bold text-[#0E1324]">
            {buildTypeSubjectBadge(m)}
          </span>
          {isFreeDemo ? (
            <span className="inline-flex items-center rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              Free
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
              <Lock className="h-2.5 w-2.5 text-[#FF6B00]" />
              Paid
            </span>
          )}
        </div>

        <h3 className="mt-2.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#0E1324]">
          {m.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {Number(m.questionCount) > 0 && (
            <span className="font-semibold text-[#0E1324]">
              {m.questionCount} Qs
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock
              className={`h-3.5 w-3.5 ${
                hasLive ? 'text-[#FF6B00]' : 'text-slate-400'
              }`}
            />
            {m.duration_minutes} min
          </span>
          <span>
            {Number(m.negative_marks) === 0
              ? `+${m.positive_marks || 1} / No Negative`
              : `+${m.positive_marks || 1} / -${m.negative_marks}`}
          </span>
        </div>
      </div>

      <GatedStartButton
        href={`/test/${m.id}`}
        requiredPassKey={requiredPassKey}
        targetTitle={targetTitle || m.title}
        className={`mt-4 inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-bold text-white transition ${
          hasLive
            ? 'bg-[#FF6B00] hover:bg-[#EA580C]'
            : 'bg-[#0E1324] hover:bg-slate-800'
        }`}
      >
        <Play className="h-3.5 w-3.5" />
        <span>Start Test →</span>
      </GatedStartButton>
    </div>
  );
}

export default function ExplorerModeView({
  initialTab = 'mocks',
  initialYear = 'all',
  mocks = [],
  pyqCards = [],
  subjects = [],
  subjectHrefBase = '/exams',
  practiceHref = '/practice',
  requiredPassKey = null,
  targetTitle = '',
  isUniversityOddTheory = false,
  theoryQuestions = [],
  emptyMocksHint = 'Subject-wise practice mocks are also available inside each Subject tab.',
}) {
  const [activeTab, setActiveTab] = useState(() => normalizeTab(initialTab));
  const [selectedYear, setSelectedYear] = useState(() =>
    normalizeYear(initialYear)
  );
  const [expandedGroups, setExpandedGroups] = useState({
    full: false,
    sectional: false,
    topic: false,
  });
  const [openTheoryIds, setOpenTheoryIds] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const normalizedQuery = searchQuery.trim().toLowerCase();

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setActiveTab(normalizeTab(params.get('tab')));
      setSelectedYear(normalizeYear(params.get('year')));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const syncUrlParams = (nextTab, nextYear) => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildQueryUrl(nextTab, nextYear);
    if (nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  };

  const handleSelectTab = (tabId) => {
    const cleanTab = normalizeTab(tabId);
    setActiveTab(cleanTab);
    syncUrlParams(cleanTab, selectedYear);
  };

  const handleSelectYear = (yearVal) => {
    const cleanYear = normalizeYear(yearVal);
    setSelectedYear(cleanYear);
    syncUrlParams('pyq', cleanYear);
  };

  // Defensive unique-ID dedupe + natural numeric sort across all mocks
  const cleanMocks = useMemo(() => {
    const seen = new Set();
    const list = [];
    (mocks ?? []).forEach((m) => {
      if (!m?.id || seen.has(m.id)) return;
      seen.add(m.id);
      list.push(m);
    });
    return sortMocksNaturally(list);
  }, [mocks]);

  const matchesSearch = (m) => {
    if (!normalizedQuery) return true;
    return [
      m.title,
      m.subject_name,
      m.topic_name,
      m.test_type,
      m.canonicalSubject?.label,
      m.canonicalSubject?.shortLabel,
    ].some((val) =>
      String(val || '')
        .toLowerCase()
        .includes(normalizedQuery)
    );
  };

  const groupedMocks = useMemo(() => {
    const full = [];
    const sectional = [];
    const topic = [];
    cleanMocks.forEach((m) => {
      if (!matchesSearch(m)) return;
      if (m.test_type === 'topic') topic.push(m);
      else if (m.test_type === 'sectional') sectional.push(m);
      else full.push(m);
    });
    return {
      full: sortMocksNaturally(full),
      sectional: sortMocksNaturally(sectional),
      topic: sortMocksNaturally(topic),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanMocks, normalizedQuery]);

  // Build parent Subject groups containing BOTH Sectional + Topic-Wise tests
  const subjectGroups = useMemo(() => {
    const groupMap = new Map();

    // Seed with exam's configured DB subjects so links to /exams/:cat/:exam/:subject always exist
    const slugBySubjectId = new Map();
    (subjects ?? []).forEach((s) => {
      if (s?.id && s?.slug) slugBySubjectId.set(s.id, s.slug);
    });

    const ensureGroup = (key, label, shortLabel, matchedExamSubjectId) => {
      if (!groupMap.has(key)) {
        const slug = matchedExamSubjectId
          ? slugBySubjectId.get(matchedExamSubjectId) || null
          : null;
        groupMap.set(key, {
          key,
          label: label || 'Mixed Practice',
          shortLabel: shortLabel || label || 'Mixed',
          slug,
          sectional: [],
          topic: [],
        });
      } else if (!groupMap.get(key).slug && matchedExamSubjectId) {
        groupMap.get(key).slug = slugBySubjectId.get(matchedExamSubjectId) || null;
      }
      return groupMap.get(key);
    };

    cleanMocks.forEach((m) => {
      if (m.test_type !== 'sectional' && m.test_type !== 'topic') return;
      const cs = m.canonicalSubject || {
        key: 'mixed',
        label: 'Mixed Practice',
        shortLabel: 'Mixed',
        matchedExamSubjectId: null,
      };
      const grp = ensureGroup(
        cs.key,
        cs.label,
        cs.shortLabel,
        cs.matchedExamSubjectId
      );
      if (m.test_type === 'topic') grp.topic.push(m);
      else grp.sectional.push(m);
    });

    // Also include empty configured DB subjects so none disappear on University/0-mock exams
    (subjects ?? []).forEach((s) => {
      const exists = Array.from(groupMap.values()).some(
        (g) => g.slug === s.slug || g.label.toLowerCase() === String(s.name || '').toLowerCase()
      );
      if (!exists) {
        const k = String(s.slug || s.id);
        groupMap.set(k, {
          key: k,
          label: s.name,
          shortLabel: s.name,
          slug: s.slug,
          sectional: [],
          topic: [],
        });
      }
    });

    return Array.from(groupMap.values())
      .map((g) => ({
        ...g,
        sectional: sortMocksNaturally(g.sectional),
        topic: sortMocksNaturally(g.topic),
        totalCount: g.sectional.length + g.topic.length,
      }))
      .sort((a, b) => {
        if (a.key === 'mixed' && b.key !== 'mixed') return 1;
        if (b.key === 'mixed' && a.key !== 'mixed') return -1;
        return b.totalCount - a.totalCount || a.label.localeCompare(b.label);
      });
  }, [cleanMocks, subjects]);

  const yearCountMap = useMemo(() => {
    const counts = new Map();
    (pyqCards ?? []).forEach((c) => {
      if (!c.year) return;
      const y = String(c.year);
      counts.set(y, (counts.get(y) || 0) + 1);
    });
    return counts;
  }, [pyqCards]);

  const yearPills = useMemo(() => {
    const extraYears = Array.from(yearCountMap.keys())
      .filter((y) => !CORE_YEARS.includes(y))
      .sort((a, b) => Number(b) - Number(a));
    return [...CORE_YEARS, ...extraYears];
  }, [yearCountMap]);

  const filteredPyqCards = useMemo(() => {
    const byYear =
      selectedYear === 'all'
        ? pyqCards
        : (pyqCards ?? []).filter((c) => String(c.year || '') === selectedYear);
    if (!normalizedQuery) return byYear;
    return byYear.filter((c) =>
      [c.title, c.shiftOrSubject, c.year].some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(normalizedQuery)
      )
    );
  }, [pyqCards, selectedYear, normalizedQuery]);

  const toggleGroupExpand = (key) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleTheory = (id) => {
    setOpenTheoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Unified Top Mode Tabs + Search Bar */}
      <div
        role="tablist"
        aria-label="Explorer sections"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {TAB_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count =
              tab.id === 'mocks'
                ? cleanMocks.length
                : tab.id === 'pyq'
                  ? pyqCards.length
                  : subjectGroups.filter((g) => g.totalCount > 0 || g.slug).length;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold transition ${
                  isActive
                    ? 'bg-[#0E1324] text-white shadow-xs'
                    : 'bg-transparent text-slate-600 hover:bg-white hover:text-[#0E1324]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-[#FF6B00] text-white'
                      : 'border border-[#E2E8F0] bg-white text-[#0E1324]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-auto sm:min-w-[280px] sm:max-w-sm">
          <ExplorerSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
            placeholder={
              activeTab === 'pyq'
                ? 'Search PYQ papers...'
                : activeTab === 'subjects'
                  ? 'Search subject, topic, or #01...'
                  : 'Search mocks, subjects, or #01...'
            }
            ariaLabel="Search mocks, PYQs, or subjects"
          />
        </div>
      </div>

      {/* TAB 1: MOCK TESTS (Natural ascending #01, #02, #03... + Subject badges) */}
      {activeTab === 'mocks' && (
        <div className="space-y-8">
          {groupedMocks.full.length +
            groupedMocks.sectional.length +
            groupedMocks.topic.length >
          0 ? (
            GROUP_CONFIG.map(({ key, label, limit }) => {
              const items = groupedMocks[key] || [];
              if (items.length === 0) return null;
              const isExpanded = Boolean(expandedGroups[key] || normalizedQuery);
              const visibleItems = isExpanded ? items : items.slice(0, limit);
              const remaining = Math.max(0, items.length - limit);

              return (
                <section key={key}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-lg font-extrabold text-[#0E1324]">
                        {label}
                      </h2>
                      <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 text-xs font-bold text-[#0E1324]">
                        {items.length}
                      </span>
                    </div>
                    {remaining > 0 && !normalizedQuery && (
                      <button
                        type="button"
                        onClick={() => toggleGroupExpand(key)}
                        className="text-xs font-bold text-[#FF6B00] hover:underline"
                      >
                        {isExpanded
                          ? `Show Top ${limit}`
                          : `View More (${remaining} more) →`}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleItems.map((m) => (
                      <MockTestCard
                        key={m.id}
                        m={m}
                        requiredPassKey={requiredPassKey}
                        targetTitle={targetTitle}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          ) : normalizedQuery && cleanMocks.length > 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center">
              <Search className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-bold text-[#0E1324]">
                No mock tests match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
              >
                Clear Search
              </button>
            </div>
          ) : isUniversityOddTheory && theoryQuestions.length > 0 ? null : (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[#FF6B00]" />
              <p className="mt-2 text-sm font-bold text-[#0E1324]">
                Explore Subject Mocks or Year-Wise PYQs
              </p>
              <p className="mt-1 text-xs text-slate-600">{emptyMocksHint}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectTab('pyq')}
                  className="rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Open Year-Wise PYQs ({pyqCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('subjects')}
                  className="rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                >
                  Browse {subjects.length} Subjects →
                </button>
              </div>
            </div>
          )}

          {/* University Odd Semester Expected Theory Q&A Preview */}
          {isUniversityOddTheory && theoryQuestions.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#0E1324]">
                  Expected Theory Q&amp;A ({theoryQuestions.length})
                </h2>
                <button
                  type="button"
                  onClick={() => handleSelectTab('subjects')}
                  className="text-xs font-bold text-[#FF6B00] hover:underline"
                >
                  Open Subject-Wise Theory →
                </button>
              </div>

              <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                {theoryQuestions.slice(0, 8).map((tq, idx) => {
                  const isOpen = Boolean(openTheoryIds[tq.id]);
                  const answerText =
                    tq.model_answer_en || tq.answer_text || tq.answer || '';
                  return (
                    <div key={tq.id}>
                      <button
                        type="button"
                        onClick={() => toggleTheory(tq.id)}
                        className="flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#F8FAFC]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#0E1324] px-2 py-0.5 text-[10px] font-bold text-white">
                              Q{idx + 1}
                            </span>
                            {tq.unit_name && (
                              <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 text-[10px] font-bold text-[#0E1324]">
                                {tq.unit_name}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-[#0E1324]">
                            {tq.question_en || tq.question_text || tq.question}
                          </p>
                        </div>
                        <ChevronDown
                          className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            isOpen ? 'rotate-180 text-[#FF6B00]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && answerText && (
                        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4">
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                            Model Answer
                          </p>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#0E1324]">
                            {answerText}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: PYQ (YEAR-WISE) */}
      {activeTab === 'pyq' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0E1324]">
                Previous Year Question Papers
              </h2>
              <p className="text-xs text-slate-600">
                Tap a year below to attempt official Previous Year Question Papers directly in Fullscreen CBT mode.
              </p>
            </div>
            <Link
              href="/pyq"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6B00] hover:underline"
            >
              <span>Full PYQ Library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
            {yearPills.map((yearVal) => {
              const isAll = yearVal === 'all';
              const isSelected = selectedYear === yearVal;
              const count = isAll
                ? pyqCards.length
                : yearCountMap.get(yearVal) || 0;
              const hasPapers = count > 0;

              return (
                <button
                  key={yearVal}
                  type="button"
                  onClick={() => handleSelectYear(yearVal)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                    isSelected
                      ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-xs'
                      : hasPapers
                        ? 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-400 hover:border-slate-300 hover:text-slate-600'
                  }`}
                >
                  {isAll ? 'All Years' : yearVal}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : hasPapers
                          ? 'bg-[#F3F8FF] text-[#0E1324]'
                          : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredPyqCards.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPyqCards.map((card) => (
                <div
                  key={card.key}
                  className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {card.year && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#0E1324] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            <Calendar className="h-3 w-3 text-[#FF6B00]" />
                            {card.year}
                          </span>
                        )}
                        {card.shiftOrSubject && (
                          <span className="rounded-md bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                            {card.shiftOrSubject}
                          </span>
                        )}
                      </div>
                    <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                        <Lock className="h-2.5 w-2.5 text-[#FF6B00]" />
                        {card.isDemo ? 'Free' : 'Paid'}
                      </span>
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#0E1324]">
                      {card.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      {card.questionCount > 0 && (
                        <span className="font-semibold text-[#0E1324]">
                          {card.questionCount} Qs
                        </span>
                      )}
                      {card.durationMinutes && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                          {card.durationMinutes} min
                        </span>
                      )}
                      {card.stageOrTag && (
                        <span className="rounded bg-[#F3F8FF] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                          {card.stageOrTag}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <GatedStartButton
                      href={card.mockId ? `/test/${card.mockId}` : practiceHref}
                      requiredPassKey={requiredPassKey}
                      targetTitle={targetTitle || card.title}
                      className="inline-flex items-center justify-center gap-2 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#EA580C]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Attempt as CBT Mock →</span>
                    </GatedStartButton>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-bold text-[#0E1324]">
                {selectedYear === 'all'
                  ? 'No PYQ papers published for this section yet.'
                  : `No PYQ papers found for ${selectedYear}.`}
              </p>
              {selectedYear !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectYear('all')}
                  className="mt-4 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Show All Years
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ORIGINAL SUBJECT CARDS GRID (dedicated 50-mock list view per subject) */}
      {activeTab === 'subjects' && (
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#0E1324]">
              Subjects ({subjects.length})
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Subject-Wise Practice Mocks
            </span>
          </div>

          {(() => {
            const mappedCountsBySlug = new Map();
            subjectGroups.forEach((g) => {
              if (g.slug) {
                mappedCountsBySlug.set(g.slug, {
                  sectional: g.sectional.length,
                  topic: g.topic.length,
                  total: g.totalCount,
                });
              }
            });

            const filteredSubjectCards = (subjects ?? []).filter((subj) => {
              if (!normalizedQuery) return true;
              const matchName =
                String(subj.name || '')
                  .toLowerCase()
                  .includes(normalizedQuery) ||
                String(subj.badge || '')
                  .toLowerCase()
                  .includes(normalizedQuery);
              if (matchName) return true;
              const grp = subjectGroups.find((g) => g.slug === subj.slug);
              if (!grp) return false;
              return [...grp.sectional, ...grp.topic].some(matchesSearch);
            });

            if (filteredSubjectCards.length === 0) {
              return (
                <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center text-sm text-slate-500">
                  {normalizedQuery ? (
                    <>
                      <p className="font-semibold text-[#0E1324]">
                        No subjects match &ldquo;{searchQuery}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="mt-3 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-[#FF6B00]"
                      >
                        Clear Search
                      </button>
                    </>
                  ) : (
                    'Subjects for this selection are managed in Admin Studio.'
                  )}
                </div>
              );
            }

            return (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSubjectCards.map((subj) => {
                  const counts = mappedCountsBySlug.get(subj.slug);
                  const liveCount = Math.max(
                    Number(subj.liveCount || 0),
                    Number(counts?.total || 0)
                  );
                  const hasLive = liveCount > 0;
                  const metaLabel = isUniversityOddTheory
                    ? 'Theory Q&A + 5 Model Papers'
                    : counts && counts.total > 0
                      ? `${counts.sectional} Sectional • ${counts.topic} Topic-Wise`
                      : subj.slotCountLabel || 'Subject-Wise Practice Mocks';

                  return (
                    <Link
                      key={subj.id}
                      href={`${subjectHrefBase}/${subj.slug}`}
                      className={`group flex flex-col justify-between rounded-lg border bg-white p-5 shadow-xs transition hover:shadow-md ${
                        hasLive
                          ? 'border-[#FF6B00]/50 hover:border-[#FF6B00]'
                          : 'border-[#E2E8F0] hover:border-[#0E1324]/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]">
                            {subj.badge || 'Subject'}
                          </span>
                          {hasLive ? (
                            <span className="rounded-md bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                              {liveCount} Ready
                            </span>
                          ) : (
                            <span className="rounded-md bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                              0 Live
                            </span>
                          )}
                        </div>
                        <h3
                          className={`mt-3 text-base font-extrabold text-[#0E1324] ${
                            hasLive ? 'group-hover:text-[#FF6B00]' : ''
                          }`}
                        >
                          {subj.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {metaLabel}
                        </p>
                      </div>

                      <div
                        className={`mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold ${
                          hasLive ? 'text-[#FF6B00]' : 'text-[#0E1324]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <Layers
                            className={`h-3.5 w-3.5 ${
                              hasLive ? 'text-[#FF6B00]' : 'text-slate-400'
                            }`}
                          />
                          {isUniversityOddTheory
                            ? 'Study Q&A'
                            : '#001 – #050 Mocks'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          Open Mocks{' '}
                          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
