'use client';

import { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import {
  ALL_ROLES,
  ROLE_PERMISSIONS_GUIDE,
  canModifyTargetUser,
  getRoleDisplayLabel,
  isStaffRole,
} from '@/lib/rbac';

const PAGE_SIZE = 20;

export default function AdminUsersClient({
  initialUsers,
  batches,
  currentUserId,
  currentUserRole = 'admin',
}) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('all'); // all | active | suspended | staff
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [busyKey, setBusyKey] = useState('');
  const [selectedBatchByUser, setSelectedBatchByUser] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs] = useState(() => Date.now());

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (activityFilter === 'active' && u.is_suspended) return false;
      if (activityFilter === 'suspended' && !u.is_suspended) return false;
      if (activityFilter === 'staff' && !isStaffRole(u.role)) return false;

      if (roleFilter !== 'all' && u.role !== roleFilter) return false;

      if (!q) return true;
      return (
        String(u.full_name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.target_exam || '').toLowerCase().includes(q)
      );
    });
  }, [users, query, activityFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  async function handleRoleChange(targetUser, nextRole) {
    setBusyKey(`role-${targetUser.id}`);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'role',
          userId: targetUser.id,
          role: nextRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not update role.', true);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
      );
      notify(
        `Updated ${targetUser.full_name} to ${getRoleDisplayLabel(nextRole)}.`
      );
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleSuspend(targetUser) {
    const suspending = !targetUser.is_suspended;
    let reason = '';
    if (suspending) {
      const input = window.prompt(
        `Optional reason for suspending ${targetUser.full_name}:`,
        'Account suspended due to policy violation'
      );
      if (input === null) return;
      reason = input.trim();
    } else if (
      !window.confirm(`Restore active access for ${targetUser.full_name}?`)
    ) {
      return;
    }

    setBusyKey(`suspend-${targetUser.id}`);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: suspending ? 'suspend' : 'restore',
          userId: targetUser.id,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not update suspension state.', true);
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id
            ? {
                ...u,
                is_suspended: suspending,
                suspended_reason: suspending ? reason : '',
              }
            : u
        )
      );
      notify(
        suspending
          ? `Suspended ${targetUser.full_name}.`
          : `Restored ${targetUser.full_name}.`
      );
    } finally {
      setBusyKey('');
    }
  }

  async function handleResetTrial(userId) {
    setBusyKey(`trial-${userId}`);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_trial', userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not reset free trial.', true);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, trial_used: false } : u))
      );
      notify('Free trial reset for learner.');
    } finally {
      setBusyKey('');
    }
  }

  async function handleGrantEnrollment(userId) {
    const batchId = selectedBatchByUser[userId] || batches[0]?.id;
    if (!batchId) {
      notify('Create a batch or pass first.', true);
      return;
    }

    setBusyKey(`enroll-${userId}`);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, batchId }),
      });
      const data = await res.json();
      if (!res.ok || !data?.enrollment) {
        notify(data?.error || 'Could not enroll user.', true);
        return;
      }

      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          const rest = (u.enrollments || []).filter(
            (e) => e.id !== data.enrollment.id
          );
          return { ...u, enrollments: [data.enrollment, ...rest] };
        })
      );
      notify(`Granted "${data.enrollment.batches?.title || 'Batch'}" access.`);
    } finally {
      setBusyKey('');
    }
  }

  async function handleRevokeEnrollment(userId, enrollmentId) {
    setBusyKey(`revoke-${enrollmentId}`);
    try {
      const res = await fetch(
        `/api/admin/users?enrollmentId=${encodeURIComponent(enrollmentId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not revoke enrollment.', true);
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                enrollments: (u.enrollments || []).filter(
                  (e) => e.id !== enrollmentId
                ),
              }
            : u
        )
      );
      notify('Enrollment revoked.');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          Users, 5-Role RBAC &amp; Account Governance
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Assign Owner/Admin/Editor/Reviewer/Learner roles, suspend or restore
          learner accounts, and manage batch enrollments.
        </p>
      </div>

      {/* Mandatory Role Permissions Guide Card (#8) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#FF6B00]" />
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#0E1324]">
            Role Permissions Guide
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ROLE_PERMISSIONS_GUIDE.map((item) => (
            <div
              key={item.role}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
            >
              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${item.badgeClass}`}
              >
                {item.title}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Search, Activity Filter & Role Filter (#13) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or target exam..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0E1324] placeholder-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            {[
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'suspended', label: 'Suspended' },
              { key: 'staff', label: 'Staff' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setActivityFilter(opt.key);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activityFilter === opt.key
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
          >
            <option value="all">All Roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {getRoleDisplayLabel(r)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Users List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Showing {pagedUsers.length} of {filteredUsers.length} matching
            accounts ({users.length} total)
          </span>
          <span>
            Page {safePage} of {totalPages}
          </span>
        </div>

        {pagedUsers.map((u) => {
          const isSelf = u.id === currentUserId;
          const isOwnerTarget = u.role === 'owner';
          const permCheck = canModifyTargetUser({
            actorRole: currentUserRole,
            actorId: currentUserId,
            targetRole: u.role,
            targetId: u.id,
          });

          return (
            <div
              key={u.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs ${
                u.is_suspended ? 'border-rose-200 bg-rose-50/20' : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={u.full_name}
                    avatarUrl={u.avatar_url}
                    size="md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0E1324]">
                        {u.full_name}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          isOwnerTarget
                            ? 'bg-amber-100 text-[#C2410C]'
                            : u.role === 'admin'
                              ? 'bg-orange-100 text-[#FF6B00]'
                              : isStaffRole(u.role)
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {getRoleDisplayLabel(u.role)}
                      </span>
                      {u.is_suspended && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          SUSPENDED
                        </span>
                      )}
                      {u.target_exam && (
                        <span className="rounded-full bg-[#F3F8FF] px-2 py-0.5 text-[10px] font-semibold text-[#0E1324]">
                          {u.target_exam}
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-[10px] font-bold text-emerald-700">
                          (You)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {u.email || u.id}
                      {u.phone ? ` • ${u.phone}` : ''}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500">
                      <span>{u.attemptsCount} Attempts</span>
                      <span>•</span>
                      <span>{u.reportsCount} Reports</span>
                      {u.is_suspended && u.suspended_reason && (
                        <>
                          <span>•</span>
                          <span className="text-rose-600">
                            Reason: {u.suspended_reason}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    disabled={
                      isSelf || !permCheck.allowed || busyKey === `role-${u.id}`
                    }
                    onChange={(e) => handleRoleChange(u, e.target.value)}
                    title={
                      isOwnerTarget
                        ? 'Owner accounts cannot be modified'
                        : 'Assign account role'
                    }
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0E1324] disabled:opacity-50"
                  >
                    {ALL_ROLES.map((r) => (
                      <option
                        key={r}
                        value={r}
                        disabled={r === 'owner' && currentUserRole !== 'owner'}
                      >
                        {getRoleDisplayLabel(r)}
                      </option>
                    ))}
                  </select>

                  {!isOwnerTarget && !isSelf && (
                    <button
                      type="button"
                      disabled={busyKey === `suspend-${u.id}`}
                      onClick={() => handleToggleSuspend(u)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                        u.is_suspended
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {u.is_suspended ? (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" />
                          <span>Suspend</span>
                        </>
                      )}
                    </button>
                  )}

                  {u.trial_used && (
                    <button
                      type="button"
                      disabled={busyKey === `trial-${u.id}`}
                      onClick={() => handleResetTrial(u.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Trial</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Enrollments */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(u.enrollments || []).length === 0 ? (
                    <span className="text-xs text-slate-400">
                      No batch enrollments
                    </span>
                  ) : (
                    u.enrollments.map((en) => {
                      const active = new Date(en.expires_at).getTime() > nowMs;
                      return (
                        <span
                          key={en.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <Crown className="h-3 w-3" />
                          <span>
                            {en.batches?.title || 'Batch'} •{' '}
                            {active ? 'Active' : 'Expired'} (
                            {new Date(en.expires_at).toLocaleDateString('en-IN')}
                            )
                          </span>
                          <button
                            type="button"
                            disabled={busyKey === `revoke-${en.id}`}
                            onClick={() =>
                              handleRevokeEnrollment(u.id, en.id)
                            }
                            aria-label="Revoke enrollment"
                            className="ml-1 text-rose-600 hover:text-rose-800"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>

                {batches.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedBatchByUser[u.id] || batches[0]?.id || ''}
                      onChange={(e) =>
                        setSelectedBatchByUser((prev) => ({
                          ...prev,
                          [u.id]: e.target.value,
                        }))
                      }
                      className="max-w-[200px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0E1324]"
                    >
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.validity_days} Days)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busyKey === `enroll-${u.id}`}
                      onClick={() => handleGrantEnrollment(u.id)}
                      className="rounded-xl bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
                    >
                      {busyKey === `enroll-${u.id}`
                        ? 'Enrolling...'
                        : 'Grant Access'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 font-bold text-[#0E1324] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <span className="font-semibold text-slate-600">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 font-bold text-[#0E1324] disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
