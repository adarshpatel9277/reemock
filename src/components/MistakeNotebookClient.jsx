'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookX,
  Bookmark,
  CheckCircle2,
  Filter,
  Languages,
  Play,
  XCircle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import VideoSolutionToggle from '@/components/VideoSolutionToggle';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export default function MistakeNotebookClient({
  mistakes,
  initialBookmarkedIds,
  userId,
}) {
  const [lang, setLang] = useState('en');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [testFilter, setTestFilter] = useState('all');
  const [bookmarkedSet, setBookmarkedSet] = useState(
    () => new Set(initialBookmarkedIds)
  );

  const filterOptions = useMemo(() => {
    const sections = new Set();
    const testsMap = new Map();
    mistakes.forEach((m) => {
      if (m.sectionName) sections.add(m.sectionName);
      if (m.testId && !testsMap.has(m.testId)) {
        testsMap.set(m.testId, m.testTitle || 'Mock Test');
      }
    });
    return {
      sections: Array.from(sections).sort(),
      tests: Array.from(testsMap.entries()).map(([id, title]) => ({
        id,
        title,
      })),
    };
  }, [mistakes]);

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (sectionFilter !== 'all' && m.sectionName !== sectionFilter) {
        return false;
      }
      if (testFilter !== 'all' && m.testId !== testFilter) {
        return false;
      }
      return true;
    });
  }, [mistakes, sectionFilter, testFilter]);

  async function toggleBookmark(questionId) {
    const supabase = createClient();
    const exists = bookmarkedSet.has(questionId);
    if (exists) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId);
      if (!error) {
        setBookmarkedSet((prev) => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
      }
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .upsert({ user_id: userId, question_id: questionId });
      if (!error) {
        setBookmarkedSet((prev) => new Set(prev).add(questionId));
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            <BookX className="h-3.5 w-3.5" />
            Auto-Collected From Latest Attempts
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Mistake Notebook ({mistakes.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Every question you answered incorrectly in your latest attempts is
            collected here automatically for fast revision.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
          <Languages className="ml-2 h-4 w-4 text-[#FF6B00]" />
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              lang === 'en'
                ? 'bg-[#0E1324] text-white'
                : 'text-slate-600 hover:text-[#0E1324]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('hi')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              lang === 'hi'
                ? 'bg-[#0E1324] text-white'
                : 'text-slate-600 hover:text-[#0E1324]'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
            <Filter className="h-3 w-3" /> Section Name
          </label>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="all">All Sections</option>
            {filterOptions.sections.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Mock Test
          </label>
          <select
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="all">All Mock Tests</option>
            {filterOptions.tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mistakes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <EmptyStateGraphic />
          <p className="mt-3 text-base font-bold text-[#0E1324]">
            Zero active mistakes!
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Any question you answer wrong in a mock test will appear here until
            you master it.
          </p>
        </div>
      ) : filteredMistakes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No mistakes match the selected section or mock test filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMistakes.map((item, idx) => {
            const questionText =
              lang === 'hi' && item.questionHi
                ? item.questionHi
                : item.questionEn;
            const options =
              lang === 'hi' &&
              Array.isArray(item.optionsHi) &&
              item.optionsHi.some(Boolean)
                ? item.optionsHi
                : item.optionsEn ?? [];
            const explanation =
              lang === 'hi' && item.explanationHi
                ? item.explanationHi
                : item.explanationEn;
            const isBookmarked = bookmarkedSet.has(item.questionId);

            return (
              <div
                key={item.questionId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-rose-50 px-2 py-0.5 font-bold text-rose-700">
                      Mistake #{idx + 1}
                    </span>
                    <span className="rounded bg-[#F8FAFC] px-2 py-0.5 font-medium text-slate-700">
                      {item.sectionName}
                    </span>
                    <span className="font-semibold text-[#FF6B00]">
                      {item.testTitle}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.questionId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        isBookmarked
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          isBookmarked ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                      <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                    </button>

                    {item.testId && (
                      <Link
                        href={`/test/${item.testId}`}
                        style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-white transition hover:opacity-95"
                      >
                        <Play className="h-3 w-3" />
                        <span>Practice Test Again</span>
                      </Link>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm font-semibold leading-relaxed text-[#0E1324]">
                  {questionText}
                </p>

                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={`Mistake ${idx + 1} figure`}
                    className="mt-3 max-h-60 rounded-xl border border-slate-200 object-contain"
                  />
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {options.map((optText, optIdx) => {
                    const isCorrect = optIdx === item.correctOption;
                    const isWrongChoice = optIdx === item.selectedOption;

                    let optStyle =
                      'border-slate-200 bg-[#F8FAFC] text-slate-700';
                    if (isCorrect) {
                      optStyle =
                        'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900';
                    } else if (isWrongChoice) {
                      optStyle =
                        'border-rose-300 bg-rose-50 font-medium text-rose-900';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${optStyle}`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="font-bold">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span>{optText}</span>
                        </div>
                        {isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {isWrongChoice && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {explanation && (
                  <div className="mt-4 rounded-xl border border-blue-200 bg-[#F3F8FF] p-3 text-xs leading-relaxed text-slate-700">
                    <span className="font-bold text-[#0E1324]">
                      Explanation:{' '}
                    </span>
                    {explanation}
                  </div>
                )}

                <VideoSolutionToggle url={item.videoSolutionUrl} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
