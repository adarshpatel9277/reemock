'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  IndianRupee,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import AdminPaginationBar from '@/components/AdminPaginationBar';

const PAYMENTS_PAGE_SIZE = 25;

const STATUS_PRIORITY = {
  pending: 0,
  approved: 1,
  rejected: 2,
};

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

function sortRequests(list) {
  return [...(list || [])].sort((a, b) => {
    const pa = STATUS_PRIORITY[a.status] ?? 9;
    const pb = STATUS_PRIORITY[b.status] ?? 9;
    if (pa !== pb) return pa - pb;
    const ta = a.created_at ? Date.parse(a.created_at) : 0;
    const tb = b.created_at ? Date.parse(b.created_at) : 0;
    return tb - ta;
  });
}

function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminPaymentsClient({
  initialRequests = [],
  passPlans = [],
}) {
  const router = useRouter();
  const [requests, setRequests] = useState(() => sortRequests(initialRequests));
  const [activeFilter, setActiveFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const [grantOpen, setGrantOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantPassKey, setGrantPassKey] = useState(
    () => passPlans[0]?.pass_key || ''
  );
  const [grantDays, setGrantDays] = useState('30');
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantError, setGrantError] = useState('');

  const summary = useMemo(() => {
    return requests.reduce(
      (acc, row) => {
        if (row.status === 'pending') acc.pendingCount += 1;
        else if (row.status === 'approved') {
          acc.approvedCount += 1;
          acc.totalCollectedInr += Number(row.amount_inr || 0);
        } else if (row.status === 'rejected') acc.rejectedCount += 1;
        return acc;
      },
      {
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalCollectedInr: 0,
      }
    );
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (activeFilter === 'all') return requests;
    return requests.filter((r) => r.status === activeFilter);
  }, [requests, activeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAYMENTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRequests = filteredRequests.slice(
    (safePage - 1) * PAYMENTS_PAGE_SIZE,
    safePage * PAYMENTS_PAGE_SIZE
  );

  async function handleCopyUtr(row) {
    try {
      await navigator.clipboard.writeText(String(row.utr_number || ''));
      setCopiedId(row.id);
      setTimeout(() => setCopiedId((prev) => (prev === row.id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function submitReview(requestId, action, adminNote = '') {
    setBusyId(requestId);
    setFeedback({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/payments/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, action, adminNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data?.error || 'Could not process this request.',
        });
        return;
      }

      if (data?.request) {
        setRequests((prev) =>
          sortRequests(
            prev.map((row) => (row.id === data.request.id ? data.request : row))
          )
        );
      }
      setRejectTarget(null);
      setRejectReason('');
      setFeedback({
        type: 'success',
        text:
          action === 'approve'
            ? 'Payment approved and student pass unlocked.'
            : 'Payment request marked as rejected.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Network error while reviewing request.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualGrant(e) {
    e.preventDefault();
    setGrantError('');
    setFeedback({ type: '', text: '' });
    setGrantBusy(true);
    try {
      const res = await fetch('/api/admin/payments/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: grantEmail.trim(),
          passKey: grantPassKey,
          validityDays: Number(grantDays) || 30,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGrantError(data?.error || 'Could not grant pass.');
        return;
      }

      const grant = data?.grant || {};
      const expiryLabel = grant.expiresAt
        ? new Date(grant.expiresAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : `${grant.validityDays || 30} days`;

      setGrantOpen(false);
      setGrantEmail('');
      setGrantDays('30');
      setFeedback({
        type: 'success',
        text: `Granted ${grant.planTitle || grant.passKey} to ${grant.email} until ${expiryLabel}.`,
      });
      router.refresh();
    } catch {
      setGrantError('Network error while granting pass.');
    } finally {
      setGrantBusy(false);
    }
  }

  const filterCounts = {
    pending: summary.pendingCount,
    approved: summary.approvedCount,
    rejected: summary.rejectedCount,
    all: requests.length,
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-bold uppercase tracking-wider">Pending Requests</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-900">
            {summary.pendingCount}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-bold uppercase tracking-wider">Approved Passes</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-800">
            {summary.approvedCount}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-bold uppercase tracking-wider">Total Collected</span>
            <IndianRupee className="h-4 w-4 text-[#FF6B00]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            ₹{summary.totalCollectedInr.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-bold uppercase tracking-wider">Rejected</span>
            <XCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rose-800">
            {summary.rejectedCount}
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setActiveFilter(f.key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? 'border-[#0E1324] bg-[#0E1324] text-white'
                    : 'border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0E1324]/40'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isActive
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#F8FAFC] text-[#0E1324]'
                  }`}
                >
                  {filterCounts[f.key]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setGrantError('');
            if (!grantPassKey && passPlans[0]?.pass_key) {
              setGrantPassKey(passPlans[0].pass_key);
            }
            setGrantOpen(true);
          }}
          disabled={passPlans.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Gift className="h-3.5 w-3.5" />
          <span>Grant Pass Manually</span>
        </button>
      </div>

      {feedback.text && (
        <div
          className={`rounded-md border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Requests Table */}
      {filteredRequests.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
          <EmptyStateGraphic className="h-32 w-40" />
          <p className="mt-3 text-sm font-bold text-[#0E1324]">
            No {activeFilter === 'all' ? '' : activeFilter} UPI payment requests found.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Plan / Batch</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">UTR Number</th>
                  <th className="px-4 py-3">Submitted At</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRequests.map((row) => {
                  const isBusy = busyId === row.id;
                  const statusClass =
                    row.status === 'approved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : row.status === 'rejected'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800';

                  return (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0E1324]">
                          {row.user_name || 'Student'}
                        </p>
                        {row.user_email && (
                          <p className="text-[11px] text-slate-500">
                            {row.user_email}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0E1324]">{row.plan_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {Number(row.validity_days) || 365} days
                        </p>
                      </td>

                      <td className="px-4 py-3 font-bold text-[#0E1324]">
                        ₹{Number(row.amount_inr || 0).toLocaleString('en-IN')}
                      </td>

                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1">
                          <span className="font-mono text-xs font-bold text-[#0E1324]">
                            {row.utr_number}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyUtr(row)}
                            aria-label={`Copy UTR ${row.utr_number}`}
                            className="text-slate-500 transition hover:text-[#FF6B00]"
                          >
                            {copiedId === row.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(row.created_at)}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-md border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusClass}`}
                        >
                          {row.status}
                        </span>
                        {row.admin_note && (
                          <p className="mt-1 max-w-[180px] truncate text-[11px] text-slate-500" title={row.admin_note}>
                            {row.admin_note}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {row.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => submitReview(row.id, 'approve')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectTarget(row);
                                setRejectReason('UTR not matched');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {row.reviewed_at
                              ? formatDateTime(row.reviewed_at)
                              : 'Reviewed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#E2E8F0] p-3">
            <AdminPaginationBar
              page={safePage}
              totalPages={totalPages}
              totalCount={filteredRequests.length}
              pageSize={PAYMENTS_PAGE_SIZE}
              label="payment requests"
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/45 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!busyId) setRejectTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-[#0E1324]">
                  Reject UPI Request
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {rejectTarget.user_name || 'Student'} • UTR{' '}
                  <span className="font-mono font-semibold text-[#0E1324]">
                    {rejectTarget.utr_number}
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="reject-reason-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Rejection Reason (shown to student)
              </label>
              <textarea
                id="reject-reason-input"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="UTR not matched"
                className="mt-1.5 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-rose-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
                className="rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget.id}
                onClick={() =>
                  submitReview(rejectTarget.id, 'reject', rejectReason.trim())
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === rejectTarget.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Confirm Reject</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Grant Pass Modal */}
      {grantOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/45 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!grantBusy) setGrantOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="grant-pass-title"
            className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3
                  id="grant-pass-title"
                  className="text-lg font-extrabold text-[#0E1324]"
                >
                  Grant Pass Manually
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Unlock or extend a student&apos;s pass directly for support or testing.
                </p>
              </div>
              <button
                type="button"
                disabled={grantBusy}
                onClick={() => setGrantOpen(false)}
                aria-label="Close manual grant dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleManualGrant} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="grant-email-input"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Student Email
                </label>
                <input
                  id="grant-email-input"
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="mt-1.5 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="grant-pass-select"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Pass Plan
                </label>
                <select
                  id="grant-pass-select"
                  required
                  value={grantPassKey}
                  onChange={(e) => setGrantPassKey(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                >
                  {passPlans.map((p) => (
                    <option key={p.pass_key} value={p.pass_key}>
                      {p.title} — ₹{Number(p.price_inr || 0)} ({p.pass_key})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="grant-days-input"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Validity (Days)
                </label>
                <input
                  id="grant-days-input"
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={grantDays}
                  onChange={(e) => setGrantDays(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>

              {grantError && (
                <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {grantError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => setGrantOpen(false)}
                  className="rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={grantBusy}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00] disabled:opacity-50"
                >
                  {grantBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Grant Pass</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
