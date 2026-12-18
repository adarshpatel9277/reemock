import Link from 'next/link';
import { Play } from 'lucide-react';

export default function PracticeMockList({
  subjectName,
  mocksByNumber = {},
  totalMocks = 50,
  getPracticeHref,
  defaultMeta = 'Bilingual',
  zeroNegativeMeta = false,
}) {
  const liveEntries = [];
  const openEntries = [];

  for (let num = 1; num <= totalMocks; num += 1) {
    const test = mocksByNumber[num] || null;
    if (test?.id) {
      liveEntries.push({ num, test });
    } else {
      openEntries.push({ num, test: null });
    }
  }

  // Keep live DB-backed mocks pinned at the top and number display rows #001..#050 sequentially.
  const rows = [...liveEntries, ...openEntries].map((entry, idx) => ({
    ...entry,
    displayCode: `#${String(idx + 1).padStart(3, '0')}`,
  }));

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
      {rows.map(({ num, test, displayCode }) => {
        const isLive = Boolean(test?.id);
        const href = isLive ? `/test/${test.id}` : getPracticeHref(num);
        const title = isLive
          ? test.title
          : `${subjectName} Practice Mock ${displayCode}`;

        const metaParts = [];
        if (isLive) {
          if (Number(test.questionCount) > 0) {
            metaParts.push(`${test.questionCount} Qs`);
          }
          if (Number(test.duration_minutes) > 0) {
            metaParts.push(`${test.duration_minutes} min`);
          }
          if (zeroNegativeMeta && Number(test.negative_marks ?? 0) === 0) {
            metaParts.push('0 Negative');
          } else if (defaultMeta) {
            metaParts.push(defaultMeta);
          }
        } else if (defaultMeta) {
          metaParts.push('Question Bank Practice');
          metaParts.push(defaultMeta);
        }

        return (
          <div
            key={num}
            className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
              <span className="inline-flex w-[92px] shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-semibold text-[#64748B]">
                Mock {displayCode}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#0E1324]">
                  {title}
                </p>
                {metaParts.length > 0 && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {metaParts.join(' • ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
              {isLive ? (
                <>
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    Live
                  </span>
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Mock</span>
                  </Link>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    Open
                  </span>
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF6B00]/40 bg-white px-4 py-2 text-xs font-bold text-[#FF6B00] transition hover:bg-[#FFF5ED]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Mock</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
