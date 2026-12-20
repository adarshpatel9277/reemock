'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AlertCircle, Flag, X } from 'lucide-react';

const ISSUE_TYPES = [
  'Wrong Answer Key',
  'Question Typo / Formatting',
  'Hindi Translation Issue',
  'Explanation Error',
  'Duplicate / Outdated',
  'Other',
];

const MAX_DETAILS_LEN = 500;

export default function ReportIssueModal({
  isOpen = false,
  onClose,
  questionId = null,
  questionNumber = null,
  sectionName = '',
  testId = null,
  isLoggedIn = true,
  onSubmitted,
}) {
  const [issueType, setIssueType] = useState(ISSUE_TYPES[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [requiresLogin, setRequiresLogin] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !questionId || typeof document === 'undefined') {
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    e.stopPropagation();
    setError('');
    setRequiresLogin(false);

    if (!isLoggedIn) {
      setRequiresLogin(true);
      setError('Please sign in to report a question issue.');
      return;
    }

    if (!issueType) {
      setError('Please select an issue type.');
      return;
    }

    const trimmedDetails = details.trim();
    if (trimmedDetails.length > MAX_DETAILS_LEN) {
      setError(`Additional details must be ${MAX_DETAILS_LEN} characters or fewer.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/question-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: questionId,
          test_id: testId || null,
          issue_type: issueType,
          details: trimmedDetails,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setRequiresLogin(true);
        setError(data?.error || 'Please sign in to report a question issue.');
        return;
      }

      if (!res.ok || !data?.ok) {
        setError(
          data?.error || 'Could not submit your report. Please try again.'
        );
        return;
      }

      setDetails('');
      setIssueType(ISSUE_TYPES[0]);
      onSubmitted?.(questionId);
      onClose?.();
    } catch {
      setError('Network error while submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const subtitle = [
    questionNumber ? `Q${questionNumber}` : null,
    sectionName || null,
  ]
    .filter(Boolean)
    .join(' • ');

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose?.();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-issue-modal-title"
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#FFF7ED] text-[#FF6B00]">
                <Flag className="h-3.5 w-3.5" />
              </span>
              <h3
                id="report-issue-modal-title"
                className="text-base font-extrabold text-[#0E1324]"
              >
                Report Question Issue
              </h3>
            </div>
            {subtitle && (
              <p className="mt-1 text-xs font-medium text-slate-500">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onClose?.()}
            aria-label="Close report modal"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-slate-500 transition hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              Select Issue Type
            </p>
            <div className="space-y-1.5">
              {ISSUE_TYPES.map((type) => {
                const selected = issueType === type;
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm transition ${
                      selected
                        ? 'border-[#FF6B00] bg-[#FFF7ED] font-semibold text-[#0E1324]'
                        : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="issue_type"
                      value={type}
                      checked={selected}
                      onChange={() => setIssueType(type)}
                      className="h-4 w-4 accent-[#FF6B00]"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="report-issue-details"
                className="text-xs font-semibold text-[#0E1324]"
              >
                Additional details (optional)
              </label>
              <span className="text-[11px] text-slate-400">
                {details.length} / {MAX_DETAILS_LEN}
              </span>
            </div>
            <textarea
              id="report-issue-details"
              rows={3}
              maxLength={MAX_DETAILS_LEN}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Briefly describe what looks incorrect..."
              className="w-full resize-none rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] placeholder-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div className="space-y-1">
                <p>{error}</p>
                {requiresLogin && (
                  <Link
                    href="/login"
                    className="inline-block font-semibold text-[#FF6B00] underline"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onClose?.()}
              className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
