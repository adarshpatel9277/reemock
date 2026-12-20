import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

const STATUS_PRIORITY = {
  pending: 0,
  approved: 1,
  rejected: 2,
};

function sortUpiRequests(rows) {
  return [...(rows || [])].sort((a, b) => {
    const pa = STATUS_PRIORITY[a.status] ?? 9;
    const pb = STATUS_PRIORITY[b.status] ?? 9;
    if (pa !== pb) return pa - pb;
    const ta = a.created_at ? Date.parse(a.created_at) : 0;
    const tb = b.created_at ? Date.parse(b.created_at) : 0;
    return tb - ta;
  });
}

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { db } = auth;
  const { data, error } = await db
    .from('upi_payment_requests')
    .select(
      'id, user_id, user_email, user_name, batch_id, pass_key, plan_name, amount_inr, validity_days, utr_number, status, admin_note, reviewed_by, reviewed_at, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    return safeErrorResponse('Failed to load UPI payment requests.', 500);
  }

  const requests = sortUpiRequests(data);
  const summary = requests.reduce(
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

  return NextResponse.json(
    { requests, summary },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
