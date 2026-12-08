'use client';

import { useState } from 'react';
import { CheckCircle2, Flag } from 'lucide-react';

export default function AdminReportsList({ initialReports }) {
  const [reports, setReports] = useState(initialReports);
  const [resolvingId, setResolvingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleResolve(reportId) {
    setResolvingId(reportId);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not mark report resolved.');
        return;
      }
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch {
      setErrorMsg('Network error while resolving report.');
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Flag className="h-5 w-5 text-rose-400" />
          <span>Open Question Reports ({reports.length})</span>
        </h2>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {reports.length > 0 ? (
        <div className="divide-y divide-slate-800 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          {reports.map((report) => (
            <div
              key={report.id}
              className="flex flex-wrap items-start justify-between gap-4 p-4"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-300">
                    {report.reason}
                  </span>
                  <span className="text-slate-400">
                    Reported by{' '}
                    <strong className="text-slate-200">
                      {report.studentName}
                    </strong>
                  </span>
                  {report.sectionName && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {report.sectionName}
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 text-sm text-slate-200">
                  {report.questionText}
                </p>
              </div>

              <button
                type="button"
                disabled={resolvingId === report.id}
                onClick={() => handleResolve(report.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {resolvingId === report.id ? 'Resolving...' : 'Mark Resolved'}
                </span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
          No open question reports. All student-flagged doubts are resolved!
        </div>
      )}
    </section>
  );
}
