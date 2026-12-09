'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';

export default function AdminUsersClient({
  initialUsers,
  batches,
  currentUserId,
}) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [busyKey, setBusyKey] = useState('');
  const [selectedBatchByUser, setSelectedBatchByUser] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs] = useState(() => Date.now());

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      if (!matchesRole) return false;
      if (!q) return true;
      return (
        String(u.full_name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.target_exam || '').toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  async function handleRoleChange(userId, nextRole) {
    setBusyKey(`role-${userId}`);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'role', userId, role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not update role.', true);
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
      );
      notify(`Updated user role to ${nextRole}.`);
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
      notify('Free trial reset for student.');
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
          Users, Roles &amp; Batch Enrollments
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search students, promote teachers or admins, manually grant or revoke
          batch passes, and reset free trial status.
        </p>
      </div>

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

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or target exam..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0E1324] placeholder-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
          {['all', 'student', 'teacher', 'admin'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                roleFilter === r
                  ? 'bg-[#0E1324] text-white'
                  : 'text-slate-600 hover:text-[#0E1324]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users List */}
      <div className="space-y-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Users className="h-3.5 w-3.5" />
          Showing {filteredUsers.length} of {users.length} registered accounts
        </p>

        {filteredUsers.map((u) => {
          const isSelf = u.id === currentUserId;
          return (
            <div
              key={u.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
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
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          u.role === 'admin'
                            ? 'bg-orange-100 text-[#FF6B00]'
                            : u.role === 'teacher'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {u.role}
                      </span>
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
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    disabled={isSelf || busyKey === `role-${u.id}`}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0E1324] disabled:opacity-50"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="admin">Admin</option>
                  </select>

                  {u.trial_used && (
                    <button
                      type="button"
                      disabled={busyKey === `trial-${u.id}`}
                      onClick={() => handleResetTrial(u.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] disabled:opacity-50"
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
                            {new Date(en.expires_at).toLocaleDateString('en-IN')})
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
                      className="max-w-[200px] rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0E1324]"
                    >
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.validity_days}d)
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
      </div>
    </div>
  );
}
