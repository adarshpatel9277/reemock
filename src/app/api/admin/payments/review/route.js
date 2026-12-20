import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import {
  computeExtendedExpiry,
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';
import { logSecurityEvent } from '@/lib/audit-log';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { user: adminUser, normalizedRole, db } = auth;

  const limited = checkRateLimit(request, {
    key: 'admin-upi-review',
    limit: 60,
    windowMs: 60_000,
    userId: adminUser.id,
  });
  if (limited) return limited;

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
      'id, user_id, user_email, user_name, batch_id, pass_key, plan_name, amount_inr, validity_days, utr_number, status, admin_note, reviewed_by, reviewed_at, created_at'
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
      if (reqRow.pass_key) {
        const validityDays = Math.max(1, Number(reqRow.validity_days) || 30);
        const { data: existingPass } = await db
          .from('user_passes')
          .select('expires_at')
          .eq('user_id', reqRow.user_id)
          .eq('pass_key', reqRow.pass_key)
          .maybeSingle();

        expiresAt = computeExtendedExpiry(
          existingPass?.expires_at,
          validityDays * 24
        );

        const { error: upsertErr } = await db.from('user_passes').upsert(
          {
            user_id: reqRow.user_id,
            pass_key: reqRow.pass_key,
            starts_at: nowIso,
            expires_at: expiresAt,
            source: 'upi_manual',
          },
          { onConflict: 'user_id,pass_key' }
        );
        if (upsertErr) {
          throw new Error(upsertErr.message);
        }
      } else {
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
      }
    } catch (unlockErr) {
      // Revert approval so an approved request is never left without unlocked access.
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
            unlockErr?.message ||
            'Failed to unlock student pass. Request reverted to pending.',
        },
        { status: 500 }
      );
    }
  }

  await logSecurityEvent(db, {
    actorId: adminUser.id,
    actorRole: normalizedRole,
    action: action === 'approve' ? 'upi_payment_approved' : 'upi_payment_rejected',
    targetType: 'upi_payment_request',
    targetId: reqRow.id,
    outcome: 'success',
    summary: `${action === 'approve' ? 'Approved' : 'Rejected'} UPI request for ${reqRow.plan_name} (₹${reqRow.amount_inr})`,
    metadata: {
      pass_key: reqRow.pass_key || null,
      amount_inr: reqRow.amount_inr,
      validity_days: reqRow.validity_days,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      request: updated,
      expiresAt,
    },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
