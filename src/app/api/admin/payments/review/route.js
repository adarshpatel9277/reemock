import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import {
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { user: adminUser, db } = auth;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const requestId = String(body?.requestId || '').trim();
  const action = String(body?.action || '').trim().toLowerCase();
  const adminNote = String(body?.adminNote || '').trim().slice(0, 500);

  if (!UUID_RE.test(requestId)) {
    return NextResponse.json({ error: 'Invalid requestId.' }, { status: 400 });
  }
  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json(
      { error: 'Action must be "approve" or "reject".' },
      { status: 400 }
    );
  }

  const { data: reqRow, error: fetchErr } = await db
    .from('upi_payment_requests')
    .select('*')
    .eq('id', requestId)
    .maybeSingle();

  if (fetchErr || !reqRow) {
    return NextResponse.json(
      { error: 'Payment request not found.' },
      { status: 404 }
    );
  }

  if (reqRow.status !== 'pending') {
    return NextResponse.json(
      { error: `This request has already been ${reqRow.status}.` },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const nextStatus = action === 'approve' ? 'approved' : 'rejected';
  const nextNote =
    action === 'reject' ? adminNote || 'UTR not matched' : adminNote || null;

  // Atomically transition from pending -> approved/rejected to prevent double-processing.
  const { data: updated, error: updateErr } = await db
    .from('upi_payment_requests')
    .update({
      status: nextStatus,
      reviewed_by: adminUser.id,
      reviewed_at: nowIso,
      admin_note: nextNote,
    })
    .eq('id', reqRow.id)
    .eq('status', 'pending')
    .select(
      'id, user_id, user_email, user_name, batch_id, plan_name, amount_inr, validity_days, utr_number, status, admin_note, reviewed_by, reviewed_at, created_at'
    )
    .maybeSingle();

  if (updateErr) {
    return NextResponse.json(
      { error: updateErr.message || 'Failed to update payment request.' },
      { status: 500 }
    );
  }
  if (!updated) {
    return NextResponse.json(
      { error: 'This request has already been reviewed.' },
      { status: 409 }
    );
  }

  let expiresAt = null;
  if (action === 'approve') {
    try {
      let targetBatchId = reqRow.batch_id;
      if (!targetBatchId) {
        const passBatch = await ensureAllAccessBatch(db);
        targetBatchId = passBatch.id;
      }
      const validityDays = Math.max(1, Number(reqRow.validity_days) || 365);
      expiresAt = await extendUserEnrollmentByHours(
        db,
        reqRow.user_id,
        targetBatchId,
        validityDays * 24
      );
    } catch (enrollErr) {
      // Revert approval so the admin never leaves an approved request without access unlocked.
      await db
        .from('upi_payment_requests')
        .update({
          status: 'pending',
          reviewed_by: null,
          reviewed_at: null,
          admin_note: reqRow.admin_note || null,
        })
        .eq('id', reqRow.id);

      return NextResponse.json(
        {
          error:
            enrollErr?.message ||
            'Failed to unlock student enrollment. Request reverted to pending.',
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    request: updated,
    expiresAt,
  });
}
