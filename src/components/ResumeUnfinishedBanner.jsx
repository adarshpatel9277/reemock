'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, PlayCircle } from 'lucide-react';

const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function subscribeEmpty() {
  return () => {};
}

function readLocalDraftsSnapshot() {
  if (typeof window === 'undefined') return '[]';
  try {
    const found = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('nullmock_draft_')) {
        const testId = key.replace('nullmock_draft_', '');
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.savedAt === 'number' &&
          typeof parsed.timeLeft === 'number' &&
          parsed.timeLeft > 0
        ) {
          found.push({
            testId,
            savedAt: parsed.savedAt,
            answeredCount: Object.keys(parsed.answers || {}).length,
          });
        }
      }
    }
    return JSON.stringify(found);
  } catch {
    return '[]';
  }
}

export default function ResumeUnfinishedBanner({
  publishedTests = [],
  serverInProgress = null,
}) {
  const [mountNow] = useState(() => Date.now());
  const rawJson = useSyncExternalStore(
    subscribeEmpty,
    readLocalDraftsSnapshot,
    () => '[]'
  );

  const testTitleById = useMemo(
    () => Object.fromEntries(publishedTests.map((t) => [t.id, t.title])),
    [publishedTests]
  );

  const latestLocalDraft = useMemo(() => {
    try {
      const list = JSON.parse(rawJson || '[]');
      const fresh = list
        .filter((d) => mountNow - d.savedAt < DRAFT_MAX_AGE_MS)
        .sort((a, b) => b.savedAt - a.savedAt);
      return fresh[0] || null;
    } catch {
      return null;
    }
  }, [rawJson, mountNow]);

  const targetTestId =
    latestLocalDraft?.testId || serverInProgress?.test_id || null;
  if (!targetTestId) return null;

  const targetTitle =
    serverInProgress?.mock_tests?.title ||
    testTitleById[targetTestId] ||
    'Saved Mock Test Attempt';

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#FF6B00]/50 bg-[#FFF7ED] p-4 shadow-xs sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00] text-white">
          <PlayCircle className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
            Unfinished Attempt Detected
          </p>
          <p className="text-sm font-extrabold text-[#0E1324]">{targetTitle}</p>
          {latestLocalDraft && (
            <p className="text-xs text-slate-600">
              {latestLocalDraft.answeredCount} answer(s) saved in local recovery
              draft
            </p>
          )}
        </div>
      </div>

      <Link
        href={`/test/${targetTestId}`}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#FF6B00]"
      >
        <span>Continue Unfinished Test</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
