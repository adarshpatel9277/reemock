'use client';

import { useState } from 'react';
import { BookmarkX, CheckCircle2, Languages } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export default function BookmarksClient({ initialBookmarks, userId }) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [lang, setLang] = useState('en');
  const [removingId, setRemovingId] = useState(null);

  async function handleRemove(questionId) {
    setRemovingId(questionId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId);

      if (!error) {
        setBookmarks((prev) => prev.filter((b) => b.question_id !== questionId));
      }
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Bookmarked Questions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revise saved questions with bilingual English/Hindi solutions.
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

      {bookmarks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <EmptyStateGraphic />
          <p className="mt-3 text-sm font-semibold text-[#0E1324]">
            No bookmarked questions yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Bookmark questions during a test or solution review to revise them
            here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((item, idx) => {
            const q = item.questions;
            if (!q) return null;

            const questionText =
              lang === 'hi' && q.question_hi ? q.question_hi : q.question_en;
            const options =
              lang === 'hi' && Array.isArray(q.options_hi) && q.options_hi.length
                ? q.options_hi
                : q.options_en ?? [];
            const explanation =
              lang === 'hi' && q.explanation_hi
                ? q.explanation_hi
                : q.explanation_en;

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-orange-50 px-2 py-0.5 font-semibold text-[#FF6B00]">
                      #{idx + 1}
                    </span>
                    {q.section_name && (
                      <span className="rounded bg-[#F8FAFC] px-2 py-0.5 font-medium text-slate-700">
                        {q.section_name}
                      </span>
                    )}
                    {q.mock_tests?.title && (
                      <span className="text-slate-500">
                        {q.mock_tests.title}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(q.id)}
                    disabled={removingId === q.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    <BookmarkX className="h-3.5 w-3.5" />
                    <span>
                      {removingId === q.id ? 'Removing...' : 'Remove'}
                    </span>
                  </button>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm font-semibold leading-relaxed text-[#0E1324]">
                  {questionText}
                </p>

                {q.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={q.image_url}
                    alt="Question diagram"
                    className="mt-3 max-h-60 rounded-xl border border-slate-200 object-contain"
                  />
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correct_option;
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                          isCorrect
                            ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                            : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                        }`}
                      >
                        <span className="font-bold">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
