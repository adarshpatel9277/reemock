'use client';

import { useState } from 'react';
import { ShieldCheck, UserCheck, UserMinus, UserPlus } from 'lucide-react';

export default function AdminTeamClient({
  initialTeam = [],
  currentUserId = '',
}) {
  const [members, setMembers] = useState(initialTeam);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyEmail, setBusyEmail] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function handlePromoteTeacher(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      setError('Enter the registered email address of the teacher.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, role: 'teacher' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to assign teacher role.');
        return;
      }

      if (data?.member) {
        setMembers((prev) => {
          const without = prev.filter((m) => m.id !== data.member.id);
          return [data.member, ...without];
        });
      }
      setEmail('');
      setFeedback(`Granted Teacher Sub-Admin access to ${normalized}.`);
    } catch {
      setError('Network error while updating user role.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevertToStudent(member) {
    if (!member?.email) {
      setError('Cannot revoke access: email address unavailable for this user.');
      return;
    }

    setError('');
    setFeedback('');
    setBusyEmail(member.email);
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: member.email, role: 'student' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to revert teacher to student.');
        return;
      }

      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setFeedback(`Reverted ${member.email} back to Student.`);
    } catch {
      setError('Network error while removing teacher.');
    } finally {
      setBusyEmail('');
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0E1324]">
            <UserCheck className="h-5 w-5 text-[#FF6B00]" />
            <span>Team &amp; Sub-Admins</span>
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Teachers can create mock tests, upload questions, and upload PYQ
            PDFs, but cannot access Revenue, Batches, Coupons, or Team settings.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-600">
          {members.length} team member{members.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handlePromoteTeacher}
        className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Registered user email (e.g. faculty@example.com)"
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0E1324] placeholder-slate-400 focus:border-[#FF6B00] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          <span>{busy ? 'Assigning...' : 'Add Teacher Sub-Admin'}</span>
        </button>
      </form>

      <div className="mt-4 space-y-2.5">
        {members.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-center text-xs text-slate-500">
            No admins or teachers found.
          </p>
        ) : (
          members.map((member) => {
            const isFullAdmin = member.role === 'admin';
            const isSelf = member.id === currentUserId;
            return (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#0E1324]">
                      {member.full_name || 'Team Member'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                        isFullAdmin
                          ? 'bg-orange-100 text-[#FF6B00]'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {member.role}
                    </span>
                    {isSelf && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        You
                      </span>
                    )}
                  </div>
                  {member.email && (
                    <p className="truncate text-xs text-slate-500">
                      {member.email}
                    </p>
                  )}
                </div>

                {!isFullAdmin && !isSelf && (
                  <button
                    type="button"
                    disabled={busyEmail === member.email}
                    onClick={() => handleRevertToStudent(member)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>
                      {busyEmail === member.email ? 'Removing...' : 'Remove'}
                    </span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
