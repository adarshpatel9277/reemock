'use client';

import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Crown,
  Loader2,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import AdminPaginationBar from '@/components/AdminPaginationBar';
import {
  ALL_ROLES,
  ROLE_PERMISSIONS_GUIDE,
  canModifyTargetUser,
  getRoleDisplayLabel,
  isStaffRole,
} from '@/lib/rbac';

const PAGE_SIZE = 25;

function formatJoined(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersClient({
  initialUsers = [],
  initialTotalCount = 0,
  initialTotalPages = 1,
  batches = [],
  currentUserId,
  currentUserRole = 'admin',
}) {
  const [users, setUsers] = useState(initialUsers);
  const [totalCount, setTotalCount] = useState(initialTotalCount || initialUsers.length);
  const [totalPages, setTotalPages] = useState(Math.max(1, initialTotalPages));
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loadingPage, setLoadingPage] = useState(false);

  const [busyKey, setBusyKey] = useState('');
  const [selectedBatchByUser, setSelectedBatchByUser] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs] = useState(() => Date.now());

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  async function loadPage({
    nextPage = 1,
    nextQ = query,
    nextActivity = activityFilter,
    nextRole = roleFilter,
  } = {}) {
    setLoadingPage(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(PAGE_SIZE),
        activity: nextActivity,
        role: nextRole,
      });
      if (nextQ.trim()) params.set('q', nextQ.trim());

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not load users.', true);
        return;
      }
      setUsers(data.users ?? []);
      setTotalCount(Number(data.totalCount ?? 0));
      setTotalPages(Math.max(1, Number(data.totalPages ?? 1)));
      setPage(Number(data.page ?? nextPage));
    } catch {
      notify('Network error loading users.', true);
    } finally {
      setLoadingPage(false);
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
      notify(`Updated ${targetUser.full_name} to ${getRoleDisplayLabel(nextRole)}.`);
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
    } else if (!window.confirm(`Restore active access for ${targetUser.full_name}?`)) {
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
      notify(suspending ? `Suspended ${targetUser.full_name}.` : `Restored ${targetUser.full_name}.`);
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
          const rest = (u.enrollments || []).filter((e) => e.id !== data.enrollment.id);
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
                enrollments: (u.enrollments || []).filter((e) => e.id !== enrollmentId),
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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          Users &amp; Roles
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Compact spreadsheet view paginated strictly at 25 accounts per page via server-side Supabase range queries.
        </p>
      </div>

      {/* Role Permissions Guide */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-xs">
        <div className="mb-2.5 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#FF6B00]" />
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0E1324]">
            Role Permissions Guide
          </h2>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {ROLE_PERMISSIONS_GUIDE.map((item) => (
            <div
              key={item.role}
              className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5"
            >
              <span
                className={`inline-block rounded border px-2 py-0.5 text-[10px] font-extrabold uppercase ${item.badgeClass}`}
              >
                {item.title}
              </span>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                {item.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Search & Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadPage({ nextPage: 1, nextQ: query });
        }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-3.5 shadow-xs"
      >
        <div className="flex min-w-[240px] flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, phone, or exam..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0E1324] placeholder-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loadingPage}
            className="rounded-md bg-[#0E1324] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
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
                  loadPage({ nextPage: 1, nextActivity: opt.key });
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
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
              const nextRole = e.target.value;
              setRoleFilter(nextRole);
              loadPage({ nextPage: 1, nextRole });
            }}
            aria-label="Filter by role"
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0E1324]"
          >
            <option value="all">All Roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {getRoleDisplayLabel(r)}
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Excel-Style Compact Spreadsheet Table */}
      <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[#F1F5F9] text-[11px] font-bold uppercase text-slate-600">
              <tr>
                <th className="w-12 border border-[#CBD5E1] px-2.5 py-2 text-center">#</th>
                <th className="border border-[#CBD5E1] px-2.5 py-2">Name</th>
                <th className="border border-[#CBD5E1] px-2.5 py-2">Email</th>
                <th className="w-32 border border-[#CBD5E1] px-2.5 py-2">Role</th>
                <th className="min-w-[230px] border border-[#CBD5E1] px-2.5 py-2">Pass / Plan Status</th>
                <th className="w-28 border border-[#CBD5E1] px-2.5 py-2">Joined</th>
                <th className="w-52 border border-[#CBD5E1] px-2.5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingPage ? (
                <tr>
                  <td colSpan={7} className="border border-[#E2E8F0] px-4 py-8 text-center text-xs text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
                      Loading accounts...
                    </span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="border border-[#E2E8F0] px-4 py-8 text-center text-xs text-slate-500">
                    No matching user accounts found.
                  </td>
                </tr>
              ) : (
                users.map((u, idx) => {
                  const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
                  const isSelf = u.id === currentUserId;
                  const isOwnerTarget = u.role === 'owner';
                  const permCheck = canModifyTargetUser({
                    actorRole: currentUserRole,
                    actorId: currentUserId,
                    targetRole: u.role,
                    targetId: u.id,
                  });
                  const activeEnrollments = (u.enrollments || []).filter(
                    (en) => new Date(en.expires_at).getTime() > nowMs
                  );

                  return (
                    <tr
                      key={u.id}
                      className={
                        u.is_suspended
                          ? 'bg-rose-50/40 hover:bg-rose-50/70'
                          : 'odd:bg-white even:bg-[#F8FAFC]/60 hover:bg-[#FFF7ED]/50'
                      }
                    >
                      <td className="border border-[#E2E8F0] px-2.5 py-1.5 text-center font-mono text-[11px] text-slate-500">
                        {rowNum}
                      </td>

                      <td className="border border-[#E2E8F0] px-2.5 py-1.5">
                        <div className="flex items-center gap-2">
                          <UserAvatar src={u.avatar_url} name={u.full_name} size={24} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0E1324]">
                              {u.full_name}
                              {isSelf && (
                                <span className="ml-1 text-[10px] font-bold text-emerald-700">
                                  (You)
                                </span>
                              )}
                            </p>
                            {u.is_suspended && (
                              <span className="text-[10px] font-bold text-rose-700">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="border border-[#E2E8F0] px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
                        <span className="block max-w-[200px] truncate" title={u.email || u.id}>
                          {u.email || '—'}
                        </span>
                      </td>

                      <td className="border border-[#E2E8F0] px-2 py-1.5">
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
                          className={`w-full rounded border border-[#E2E8F0] px-1.5 py-1 text-[11px] font-bold disabled:opacity-60 ${
                            isStaffRole(u.role)
                              ? 'bg-[#FFF3EB] text-[#C2410C]'
                              : 'bg-white text-[#0E1324]'
                          }`}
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
                      </td>

                      <td className="border border-[#E2E8F0] px-2.5 py-1.5">
                        {activeEnrollments.length === 0 ? (
                          <span className="text-[11px] text-slate-400">Free</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {activeEnrollments.map((en) => (
                              <span
                                key={en.id}
                                className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800"
                              >
                                <Crown className="h-2.5 w-2.5" />
                                <span className="max-w-[110px] truncate">
                                  {en.batches?.title || 'Pass'}
                                </span>
                                <button
                                  type="button"
                                  disabled={busyKey === `revoke-${en.id}`}
                                  onClick={() => handleRevokeEnrollment(u.id, en.id)}
                                  title="Revoke pass"
                                  className="text-rose-600 hover:text-rose-800 disabled:opacity-50"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="border border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap text-[11px] text-slate-500">
                        {formatJoined(u.created_at)}
                      </td>

                      <td className="border border-[#E2E8F0] px-2 py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {batches.length > 0 && (
                            <>
                              <select
                                value={selectedBatchByUser[u.id] || batches[0]?.id || ''}
                                onChange={(e) =>
                                  setSelectedBatchByUser((prev) => ({
                                    ...prev,
                                    [u.id]: e.target.value,
                                  }))
                                }
                                aria-label="Select pass to grant"
                                className="max-w-[96px] rounded border border-[#E2E8F0] bg-white px-1 py-1 text-[10px] text-[#0E1324]"
                              >
                                {batches.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.title}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={busyKey === `enroll-${u.id}`}
                                onClick={() => handleGrantEnrollment(u.id)}
                                className="rounded bg-[#FF6B00] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
                              >
                                Grant
                              </button>
                            </>
                          )}
                          {!isOwnerTarget && !isSelf && (
                            <button
                              type="button"
                              disabled={busyKey === `suspend-${u.id}`}
                              onClick={() => handleToggleSuspend(u)}
                              title={u.is_suspended ? 'Restore user' : 'Suspend user'}
                              className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-1 text-[10px] font-bold disabled:opacity-50 ${
                                u.is_suspended
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-rose-200 bg-rose-50 text-rose-700'
                              }`}
                            >
                              {u.is_suspended ? (
                                <ShieldCheck className="h-3 w-3" />
                              ) : (
                                <Ban className="h-3 w-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminPaginationBar
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={PAGE_SIZE}
        loading={loadingPage}
        label="accounts"
        onPageChange={(nextPage) => loadPage({ nextPage })}
      />
    </div>
  );
}
