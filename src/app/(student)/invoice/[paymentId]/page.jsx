import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, FileText, Terminal } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { computeGstBreakdown } from '@/lib/enrollments';
import InvoicePrintButton from '@/components/InvoicePrintButton';

export const dynamic = 'force-dynamic';

export default async function InvoicePage({ params }) {
  const [{ paymentId }, supabase, { user, profile, role }] = await Promise.all([
    params,
    createClient(),
    getCachedUserProfile(),
  ]);

  if (!user) {
    redirect(`/sign-in?next=/invoice/${paymentId}`);
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: payment } = await db
    .from('payments')
    .select(
      'id, user_id, batch_id, razorpay_order_id, razorpay_payment_id, amount_inr, status, created_at, batches(title, plan_type, validity_days)'
    )
    .eq('id', paymentId)
    .maybeSingle();

  if (!payment) {
    notFound();
  }

  const isOwner = payment.user_id === user.id;
  const isAdmin = role === 'admin';
  if (!isOwner && !isAdmin) {
    notFound();
  }

  let studentName = profile?.full_name || user.user_metadata?.full_name || '';
  let studentEmail = isOwner ? user.email || '' : '';

  if (!isOwner && hasServiceRoleKey()) {
    const admin = createAdminClient();
    const [{ data: ownerProfile }, { data: authUser }] = await Promise.all([
      admin
        .from('profiles')
        .select('full_name')
        .eq('id', payment.user_id)
        .maybeSingle(),
      admin.auth.admin.getUserById(payment.user_id),
    ]);
    studentName = ownerProfile?.full_name || 'Student';
    studentEmail = authUser?.user?.email || '';
  }

  if (!studentName) {
    studentName = studentEmail?.split('@')[0] || 'Student';
  }

  const { totalPaid, baseAmount, gstAmount } = computeGstBreakdown(
    payment.amount_inr
  );
  const invoiceNumber = `NM-${String(payment.id).slice(0, 8).toUpperCase()}`;
  const paymentDate = new Date(payment.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Batches &amp; Payments</span>
        </Link>

        <InvoicePrintButton />
      </div>

      <div className="print-scorecard rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Terminal className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-white">Null Mock</h1>
              <p className="text-xs text-slate-400">
                Zero Noise. Pure Practice. • Tax Invoice / Payment Receipt
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                payment.status === 'paid'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{payment.status}</span>
            </span>
            <p className="mt-2 font-mono text-xs text-slate-300">
              Invoice ID: <strong>{invoiceNumber}</strong>
            </p>
            <p className="text-xs text-slate-400">Date: {paymentDate}</p>
          </div>
        </div>

        {/* Billed To & Payment Metadata */}
        <div className="grid gap-6 border-b border-slate-800 py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Billed To
            </p>
            <p className="mt-1.5 text-base font-bold text-white">
              {studentName}
            </p>
            {studentEmail && (
              <p className="text-xs text-slate-300">{studentEmail}</p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Payment Reference
            </p>
            <p className="mt-1.5 font-mono text-xs text-slate-200">
              Razorpay Payment ID:{' '}
              <strong>{payment.razorpay_payment_id || 'Pending / N/A'}</strong>
            </p>
            <p className="font-mono text-xs text-slate-400">
              Order ID: {payment.razorpay_order_id || 'N/A'}
            </p>
          </div>
        </div>

        {/* Line Item Table */}
        <div className="py-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2.5">Description</th>
                  <th className="py-2.5">Plan Type</th>
                  <th className="py-2.5">Validity</th>
                  <th className="py-2.5 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                <tr>
                  <td className="py-3 font-semibold text-white">
                    {payment.batches?.title || 'Null Mock Enrollment'}
                  </td>
                  <td className="py-3 text-xs uppercase text-slate-300">
                    {(payment.batches?.plan_type || 'batch').replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 text-slate-300">
                    {payment.batches?.validity_days ?? 365} Days
                  </td>
                  <td className="py-3 text-right font-semibold text-white">
                    ₹{baseAmount.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 18% Inclusive GST Breakdown */}
          <div className="mt-6 flex justify-end border-t border-slate-800 pt-4">
            <div className="w-full max-w-xs space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Base Taxable Value</span>
                <span>₹{baseAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>GST (18% Inclusive)</span>
                <span>₹{gstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-700 pt-2 text-base font-extrabold text-white">
                <span>Total Paid</span>
                <span>₹{totalPaid.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-slate-800 pt-4 text-[11px] text-slate-400">
          <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span>
            This is a computer-generated GST tax invoice &amp; payment receipt
            from Null Mock (reemock.vercel.app).
          </span>
        </div>
      </div>
    </div>
  );
}
