import Link from 'next/link';
import { redirect } from 'next/navigation';
import { IndianRupee, Receipt } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/payments');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: payments } = await db
    .from('payments')
    .select(
      'id, user_id, batch_id, razorpay_order_id, razorpay_payment_id, amount_inr, status, created_at, batches(title, plan_type)'
    )
    .order('created_at', { ascending: false })
    .limit(150);

  const list = payments ?? [];
  const userIds = Array.from(new Set(list.map((p) => p.user_id).filter(Boolean)));
  const profileById = {};
  const emailById = {};

  if (userIds.length > 0) {
    const { data: profs } = await db
      .from('profiles')
      .select('id, full_name')
      .in('id', userIds);
    (profs ?? []).forEach((p) => {
      profileById[p.id] = p.full_name || 'Student';
    });

    if (hasServiceRoleKey()) {
      try {
        const { data: usersPage } = await db.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        (usersPage?.users ?? []).forEach((u) => {
          emailById[u.id] = u.email || '';
        });
      } catch {
        // Ignore auth admin list failure
      }
    }
  }

  const totalPaidInr = list
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount_inr || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Razorpay Payment History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live record of checkout orders, paid transactions, and downloadable
            GST invoices.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-right">
          <p className="text-[11px] font-bold uppercase text-emerald-700">
            Total Paid Revenue
          </p>
          <p className="flex items-center justify-end gap-1 text-xl font-extrabold text-emerald-800">
            <IndianRupee className="h-4 w-4" />
            <span>{totalPaidInr.toLocaleString('en-IN')}</span>
          </p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <EmptyStateGraphic className="h-32 w-40" />
          <p className="mt-3 text-sm font-semibold text-[#0E1324]">
            No payment transactions recorded yet.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Batch / Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment / Order ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((p) => {
                  const statusColor =
                    p.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : p.status === 'failed'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200';

                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0E1324]">
                          {profileById[p.user_id] || 'Student'}
                        </p>
                        {emailById[p.user_id] && (
                          <p className="text-[11px] text-slate-500">
                            {emailById[p.user_id]}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0E1324]">
                        {p.batches?.title || 'Batch'}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0E1324]">
                        ₹{Number(p.amount_inr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusColor}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {p.razorpay_payment_id || p.razorpay_order_id || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {p.created_at
                          ? new Date(p.created_at).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'paid' ? (
                          <Link
                            href={`/invoice/${p.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            <span>Receipt</span>
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
