import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Receipt } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import { getActivePassPlans } from '@/lib/server-access';
import AdminPaymentsClient from '@/components/AdminPaymentsClient';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage({ searchParams }) {
  const [resolvedSearch, { user, role }] = await Promise.all([
    searchParams,
    getCachedUserProfile(),
  ]);
  if (!user) {
    redirect('/login?next=/admin/payments');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const LEGACY_PAGE_SIZE = 25;
  const legacyPage = Math.max(1, Number(resolvedSearch?.legacyPage || 1) || 1);
  const legacyFrom = (legacyPage - 1) * LEGACY_PAGE_SIZE;
  const legacyTo = legacyFrom + LEGACY_PAGE_SIZE - 1;

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [upiRes, razorpayRes, passPlans] = await Promise.all([
    db
      .from('upi_payment_requests')
      .select(
        'id, user_id, user_email, user_name, batch_id, pass_key, plan_name, amount_inr, validity_days, utr_number, status, admin_note, reviewed_by, reviewed_at, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(500),
    db
      .from('payments')
      .select(
        'id, user_id, batch_id, razorpay_order_id, razorpay_payment_id, amount_inr, status, created_at, batches(title, plan_type)',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range(legacyFrom, legacyTo),
    getActivePassPlans(db),
  ]);

  const upiRequests = !upiRes?.error ? upiRes?.data ?? [] : [];
  const legacyPayments = !razorpayRes?.error ? razorpayRes?.data ?? [] : [];
  const legacyTotalCount = !razorpayRes?.error
    ? Number(razorpayRes?.count ?? legacyPayments.length)
    : 0;
  const legacyTotalPages = Math.max(1, Math.ceil(legacyTotalCount / LEGACY_PAGE_SIZE));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          UPI Payment Approvals
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify 12-digit UTR references from PhonePe, GPay, or Paytm and unlock student passes in one click.
        </p>
      </div>

      <AdminPaymentsClient initialRequests={upiRequests} passPlans={passPlans} />

      {legacyPayments.length > 0 && (
        <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Legacy Razorpay History
          </h2>
          <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Batch / Plan</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {legacyPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium text-[#0E1324]">
                        {p.batches?.title || 'Batch'}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0E1324]">
                        ₹{Number(p.amount_inr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 uppercase text-[11px] font-bold text-slate-600">
                        {p.status}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {p.razorpay_payment_id || p.razorpay_order_id || '—'}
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
                  ))}
                </tbody>
              </table>
            </div>
            {legacyTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-2.5 text-xs text-slate-600">
                <span>
                  Page {legacyPage} of {legacyTotalPages} ({legacyTotalCount} records)
                </span>
                <div className="flex items-center gap-2">
                  {legacyPage > 1 && (
                    <Link
                      href={`/admin/payments?legacyPage=${legacyPage - 1}`}
                      className="rounded border border-[#E2E8F0] px-2.5 py-1 font-semibold hover:border-[#FF6B00]"
                    >
                      Previous
                    </Link>
                  )}
                  {legacyPage < legacyTotalPages && (
                    <Link
                      href={`/admin/payments?legacyPage=${legacyPage + 1}`}
                      className="rounded border border-[#E2E8F0] px-2.5 py-1 font-semibold hover:border-[#FF6B00]"
                    >
                      Next
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
