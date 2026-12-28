'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Eye,
  Flag,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import AdminReportInspectorModal from '@/components/AdminReportInspectorModal';
import AdminPaginationBar from '@/components/AdminPaginationBar';

const REPORTS_PAGE_SIZE = 25;

export default function AdminReportsList({
  initialReports,
  allowFilter = false,
}) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [filter, setFilter] = useState('open');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [inspectReportId, setInspectReportId] = useState(null);
  const [noticeMsg, setNoticeMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleUpdateStatus(reportId, status) {
    setBusyId(reportId);
    setErrorMsg('');
    setNoticeMsg('');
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

      const finalStatus = data?.status || status;
      if (allowFilter) {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status: finalStatus } : r))
        );
      } else if (finalStatus !== 'open') {
        setReports((prev) => prev.filter((r) => r.id !== reportId));
      }
      router.refresh();
    } catch {
      setErrorMsg('Network error while updating report.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(reportId) {
    setBusyId(reportId);
    setErrorMsg('');
    setNoticeMsg('');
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
      router.refresh();
    } catch {
      setErrorMsg('Network error while deleting report.');
    } finally {
      setBusyId(null);
    }
  }

  function handleInspectorUpdated({ reportId, status, questionText, sectionName }) {
    setErrorMsg('');
    setNoticeMsg(
      status === 'open'
        ? 'Report reopened.'
        : 'Question saved & report updated cleanly.'
    );

    if (allowFilter) {
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status,
                questionText: questionText || r.questionText,
                sectionName: sectionName ?? r.sectionName,
              }
            : r
        )
      );
    } else if (status !== 'open') {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    }

    router.refresh();
  }

  const visibleReports = allowFilter
    ? filter === 'all'
      ? reports
      : reports.filter((r) => (r.status || 'open') === filter)
    : reports;
  const totalPages = Math.max(1, Math.ceil(visibleReports.length / REPORTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedReports = visibleReports.slice(
    (safePage - 1) * REPORTS_PAGE_SIZE,
    safePage * REPORTS_PAGE_SIZE
  );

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
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-1">
            {[
              { id: 'open', label: 'Open' },
              { id: 'resolved', label: 'Resolved' },
              { id: 'dismissed', label: 'Dismissed' },
              { id: 'all', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setPage(1);
                }}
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

      {noticeMsg && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
          {noticeMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {visibleReports.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
          {pagedReports.map((report) => {
            const isOpen = (report.status || 'open') === 'open';
            return (
              <div
                key={report.id}
                className="flex flex-wrap items-start justify-between gap-4 p-4 transition hover:bg-[#F8FAFC]/60"
              >
                <button
                  type="button"
                  onClick={() => setInspectReportId(report.id)}
                  className="min-w-0 flex-1 space-y-1.5 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                      {report.reason}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold uppercase ${
                        report.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : report.status === 'dismissed'
                            ? 'bg-slate-100 text-slate-600'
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
                </button>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => setInspectReportId(report.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-[#FFF7ED] px-3 py-1.5 text-xs font-bold text-[#FF6B00] transition hover:border-[#FF6B00] hover:bg-orange-100 disabled:opacity-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View &amp; Edit</span>
                  </button>

                  {isOpen ? (
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleUpdateStatus(report.id, 'resolved')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {busyId === report.id ? 'Updating...' : 'Resolve'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => handleUpdateStatus(report.id, 'open')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] disabled:opacity-50"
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
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          </div>
          {visibleReports.length > REPORTS_PAGE_SIZE && (
            <div className="border-t border-slate-200 p-3">
              <AdminPaginationBar
                page={safePage}
                totalPages={totalPages}
                totalCount={visibleReports.length}
                pageSize={REPORTS_PAGE_SIZE}
                label="reports"
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          No matching question reports. All student-flagged doubts are handled!
        </div>
      )}

      {inspectReportId && (
        <AdminReportInspectorModal
          key={inspectReportId}
          reportId={inspectReportId}
          onClose={() => setInspectReportId(null)}
          onReportUpdated={handleInspectorUpdated}
        />
      )}
    </section>
  );
}
