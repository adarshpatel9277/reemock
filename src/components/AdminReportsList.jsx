'use client';

import { useState } from 'react';
import { CheckCircle2, Flag, RotateCcw, Trash2 } from 'lucide-react';

export default function AdminReportsList({
  initialReports,
  allowFilter = false,
}) {
  const [reports, setReports] = useState(initialReports);
  const [filter, setFilter] = useState('open');
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleUpdateStatus(reportId, status) {
    setBusyId(reportId);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update report.');
        return;
      }

      if (allowFilter) {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status } : r))
        );
      } else {
        setReports((prev) => prev.filter((r) => r.id !== reportId));
      }
    } catch {
      setErrorMsg('Network error while updating report.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(reportId) {
    setBusyId(reportId);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/admin/reports?id=${encodeURIComponent(reportId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not delete report.');
        return;
      }
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch {
      setErrorMsg('Network error while deleting report.');
    } finally {
      setBusyId(null);
    }
  }

  const visibleReports = allowFilter
    ? filter === 'all'
      ? reports
      : reports.filter((r) => (r.status || 'open') === filter)
    : reports;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0E1324]">
          <Flag className="h-5 w-5 text-rose-600" />
          <span>
            {allowFilter
              ? `Question Reports (${visibleReports.length})`
              : `Open Question Reports (${visibleReports.length})`}
          </span>
        </h2>

        {allowFilter && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: 'open', label: 'Open' },
              { id: 'resolved', label: 'Resolved' },
              { id: 'all', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {visibleReports.length > 0 ? (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {visibleReports.map((report) => {
            const isResolved = report.status === 'resolved';
            return (
              <div
                key={report.id}
                className="flex flex-wrap items-start justify-between gap-4 p-4"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                      {report.reason}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold uppercase ${
                        isResolved
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {report.status || 'open'}
                    </span>
                    <span className="text-slate-500">
                      Reported by{' '}
                      <strong className="text-[#0E1324]">
                        {report.studentName}
                      </strong>
                    </span>
                    {report.sectionName && (
                      <span className="rounded bg-[#F3F8FF] px-2 py-0.5 font-medium text-[#0E1324]">
                        {report.sectionName}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-700">
                    {report.questionText}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!isResolved ? (
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleUpdateStatus(report.id, 'resolved')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {busyId === report.id ? 'Updating...' : 'Mark Resolved'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleUpdateStatus(report.id, 'open')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reopen</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => handleDelete(report.id)}
                    aria-label="Delete report"
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          No matching question reports. All student-flagged doubts are handled!
        </div>
      )}
    </section>
  );
}
