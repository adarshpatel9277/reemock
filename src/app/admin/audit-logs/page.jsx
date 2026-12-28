import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getRoleDisplayLabel, isAdminOrOwner } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

export default async function AdminAuditLogsPage({ searchParams }) {
  const [resolvedSearch, { user, role }] = await Promise.all([
    searchParams,
    getCachedUserProfile(),
  ]);

  if (!user) redirect('/login?next=/admin/audit-logs');
  if (!isAdminOrOwner(role)) redirect('/admin');

  const page = Math.max(1, Number(resolvedSearch?.page || 1) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const res = await db
    .from('admin_audit_logs')
    .select('id, actor_id, actor_role, action, entity_type, entity_id, summary, created_at, profiles(full_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  const logs = !res.error ? res.data ?? [] : [];
  const totalCount = !res.error ? res.count ?? logs.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
          <History className="h-6 w-6 text-[#FF6B00]" />
          <span>Admin Audit Logs</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Immutable log of staff actions across question creation, bulk
          publishing, test publishing, role updates, and suspensions.
        </p>
      </div>

      {res.error ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <p className="font-bold">Audit Logs Table Not Initialized Yet</p>
          <p className="mt-1 text-xs">
            Run <code>supabase/migrations/20261211_pro_24_upgrade.sql</code> in
            your Supabase SQL Editor to enable persistent audit logging.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Entity</th>
                  <th className="px-5 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-xs text-slate-500"
                    >
                      No audit events recorded yet. Actions like editing roles,
                      publishing mocks, or bulk publishing questions will appear
                      here.
                    </td>
                  </tr>
                ) : (
                  logs.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                        {new Date(row.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-xs font-bold text-[#0E1324]">
                          {row.profiles?.full_name || 'Staff Member'}
                        </p>
                        {row.actor_role && (
                          <span className="text-[10px] font-semibold uppercase text-[#FF6B00]">
                            {getRoleDisplayLabel(row.actor_role)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-md bg-[#F3F8FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0E1324]">
                          {row.action}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {row.entity_type}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-700">
                        {row.summary}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
              <Link
                href={`/admin/audit-logs?page=${Math.max(1, page - 1)}`}
                className={`inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-3 py-1.5 font-bold ${
                  page <= 1 ? 'pointer-events-none opacity-40' : ''
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </Link>
              <span className="font-semibold text-slate-600">
                Page {page} of {totalPages}
              </span>
              <Link
                href={`/admin/audit-logs?page=${Math.min(totalPages, page + 1)}`}
                className={`inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-3 py-1.5 font-bold ${
                  page >= totalPages ? 'pointer-events-none opacity-40' : ''
                }`}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
