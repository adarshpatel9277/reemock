'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';

const DIFFICULTY_STYLES = {
  Easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Moderate: 'bg-amber-50 text-amber-700 border-amber-200',
  Hard: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function SyllabusDrawer({
  isOpen,
  onClose,
  category,
  subExam,
}) {
  const [openSubjects, setOpenSubjects] = useState({});
  const [topicQuery, setTopicQuery] = useState('');

  useEffect(() => {
    if (!isOpen || !subExam) return;
    const initial = {};
    if (subExam.subjects?.length) {
      initial[0] = true;
    }
    setOpenSubjects(initial);
    setTopicQuery('');
  }, [isOpen, subExam]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const normalizedQuery = topicQuery.trim().toLowerCase();

  const filteredSubjects = useMemo(() => {
    const subjects = subExam?.subjects || [];
    if (!normalizedQuery) {
      return subjects.map((subject, idx) => ({
        ...subject,
        originalIndex: idx,
        matchedTopics: subject.topics || [],
      }));
    }

    return subjects
      .map((subject, idx) => {
        const subjectNameMatches = String(subject.name || '')
          .toLowerCase()
          .includes(normalizedQuery);
        const matchedTopics = subjectNameMatches
          ? subject.topics || []
          : (subject.topics || []).filter((topic) =>
              String(topic || '')
                .toLowerCase()
                .includes(normalizedQuery)
            );

        if (!subjectNameMatches && matchedTopics.length === 0) {
          return null;
        }

        return {
          ...subject,
          originalIndex: idx,
          matchedTopics,
        };
      })
      .filter(Boolean);
  }, [subExam, normalizedQuery]);

  if (!isOpen || !subExam || !category) return null;

  const toggleSubject = (idx) => {
    setOpenSubjects((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const diffClass =
    DIFFICULTY_STYLES[subExam.difficultyLevel] ||
    'bg-[#EEF2F6] text-[#0E1324] border-[#E2E8F0]';

  const stats = [
    { label: 'Questions', value: subExam.questions },
    { label: 'Marks', value: subExam.marks },
    { label: 'Duration', value: subExam.duration },
    { label: 'Neg. Marking', value: subExam.negativeMarking },
    { label: 'Min. Qualifying', value: subExam.qualifyingCutoff },
    { label: 'Stages', value: subExam.stages },
  ];

  const allExpanded =
    filteredSubjects.length > 0 &&
    filteredSubjects.every((s) => Boolean(openSubjects[s.originalIndex]));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="syllabus-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#0E1324]/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E2E8F0] bg-white shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex h-6 items-center rounded border border-[#E2E8F0] px-2 text-[10px] font-extrabold tracking-wide"
                style={{
                  backgroundColor: category.logoBg || '#EEF2F6',
                  color: category.logoColor || '#0E1324',
                }}
              >
                {category.shortLabel || category.shortCode}
              </span>
              {subExam.conductingBody &&
                String(subExam.conductingBody).trim().toLowerCase() !==
                  String(category.shortLabel || category.shortCode)
                    .trim()
                    .toLowerCase() && (
                  <span className="text-xs font-medium text-slate-500">
                    {subExam.conductingBody}
                  </span>
                )}
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${diffClass}`}
              >
                {subExam.difficultyLevel}
              </span>
            </div>
            <h2
              id="syllabus-drawer-title"
              className="mt-2 text-lg font-extrabold text-[#0E1324] sm:text-xl"
            >
              {subExam.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              2026 Pattern & Subject-Wise Syllabus · bilingual (EN + HI)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-slate-600 transition hover:bg-[#F8FAFC] hover:text-[#0E1324] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Pattern Alert */}
          {subExam.alert && (
            <div className="mb-5 flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <span className="font-bold">2026 Pattern Alert: </span>
                <span>{subExam.alert}</span>
              </div>
            </div>
          )}

          {/* Exam Pattern Summary Block */}
          <div className="mb-6">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Exam Pattern & Marking Scheme
            </h3>
            <dl className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/50">
              {stats.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-0.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <dt className="text-xs font-medium text-slate-500">
                    {row.label}
                  </dt>
                  <dd className="text-xs font-semibold text-[#0E1324] sm:text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Subject & Topic Search Bar */}
          <div className="mb-4">
            <ExplorerSearchBar
              value={topicQuery}
              onChange={setTopicQuery}
              onClear={() => setTopicQuery('')}
              placeholder="Search subjects or topics..."
              ariaLabel={`Search subjects and topics in ${subExam.name}`}
            />
          </div>

          {/* Subject-Wise Topic Blocks */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <BookOpen className="h-3.5 w-3.5 text-[#FF6B00]" />
                Subject-Wise Syllabus ({filteredSubjects.length}
                {normalizedQuery ? ` / ${subExam.subjects?.length || 0}` : ''})
              </h3>
              {filteredSubjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (allExpanded) {
                      setOpenSubjects({});
                    } else {
                      const next = {};
                      filteredSubjects.forEach((s) => {
                        next[s.originalIndex] = true;
                      });
                      setOpenSubjects(next);
                    }
                  }}
                  className="text-xs font-semibold text-[#FF6B00] transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                >
                  {allExpanded ? 'Collapse all' : 'Expand all'}
                </button>
              )}
            </div>

            {filteredSubjects.length > 0 ? (
              <div className="space-y-2.5">
                {filteredSubjects.map((subject) => {
                  const isExpanded = Boolean(
                    normalizedQuery || openSubjects[subject.originalIndex]
                  );
                  const topicCount = subject.matchedTopics?.length || 0;

                  return (
                    <div
                      key={`${subject.name}-${subject.originalIndex}`}
                      className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSubject(subject.originalIndex)}
                        aria-expanded={isExpanded}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF6B00]"
                      >
                        <span className="text-sm font-semibold text-[#0E1324]">
                          {subject.name}
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                            {topicCount} {topicCount === 1 ? 'group' : 'groups'}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 text-[#FF6B00]' : ''
                            }`}
                          />
                        </span>
                      </button>

                      {isExpanded && (
                        <ul className="space-y-1.5 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 px-4 py-3 text-[13px] leading-relaxed text-slate-700">
                          {(subject.matchedTopics || []).map((topic, tIdx) => (
                            <li key={tIdx} className="flex items-start gap-2">
                              <span
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6B00]"
                                aria-hidden="true"
                              />
                              <span>{topic}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
                <Search className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-xs font-semibold text-[#0E1324]">
                  No subjects or topics match &ldquo;{topicQuery}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setTopicQuery('')}
                  className="mt-3 inline-flex h-8 items-center rounded-md bg-[#0E1324] px-3 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
                >
                  Clear Search
                </button>
              </div>
            )}
          </div>

          <p className="mt-4 text-[11px] text-slate-400">
            Reference: {category.pdfRef} · Always verify final post-specific
            rules against the active official recruitment notification.
          </p>
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0E1324] transition hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
          >
            Close
          </button>

          <Link
            href={category.routeHref || '/exams'}
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 text-xs font-bold text-white transition hover:bg-[#E65C00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
          >
            <span>
              Explore Live {category.shortLabel || category.shortCode} Mocks
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
