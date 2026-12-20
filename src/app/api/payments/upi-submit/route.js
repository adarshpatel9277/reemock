import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PASS_KEY_RE = /^(cat|uni):[a-z0-9-]+$/i;
const UTR_RE = /^\d{12}$/;

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return safeErrorResponse('Please sign in before submitting a payment.', 401);
  }

  const limited = checkRateLimit(request, {
    key: 'upi-submit',
    limit: 10,
    windowMs: 60_000,
    userId: user.id,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const rawPassKey = String(body?.passKey || '').trim().toLowerCase();
  const batchId = String(body?.batchId || '').trim();
  const utrNumber = String(body?.utrNumber || '').trim();

  if (!rawPassKey && !batchId) {
    return NextResponse.json(
      { error: 'Missing passKey or batchId.' },
      { status: 400 }
    );
  }

  if (rawPassKey && !PASS_KEY_RE.test(rawPassKey)) {
    return NextResponse.json(
      { error: 'Invalid pass selected.' },
      { status: 400 }
    );
  }

  if (!rawPassKey && !UUID_RE.test(batchId)) {
    return NextResponse.json(
      { error: 'Invalid batch selected.' },
      { status: 400 }
    );
  }

  if (!UTR_RE.test(utrNumber)) {
    return NextResponse.json(
      { error: 'Please enter a valid 12-digit UTR / transaction reference number.' },
      { status: 400 }
    );
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  // Authoritative server-side lookup: never trust price, title, or validity from client body.
  let planMeta = null;
  if (rawPassKey) {
    const { data: passPlan, error: passErr } = await db
      .from('pass_plans')
      .select('pass_key, title, price_inr, validity_days, is_active')
      .eq('pass_key', rawPassKey)
      .maybeSingle();

    if (passErr || !passPlan || passPlan.is_active === false) {
      return NextResponse.json(
        { error: 'Selected pass is not available.' },
        { status: 404 }
      );
    }

    const price = Number(passPlan.price_inr);
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: 'This pass does not require a UPI payment.' },
        { status: 400 }
      );
    }

    planMeta = {
      batch_id: null,
      pass_key: passPlan.pass_key,
      plan_name: passPlan.title,
      amount_inr: price,
      validity_days: Math.max(1, Number(passPlan.validity_days) || 30),
    };
  } else {
    const { data: batch, error: batchErr } = await db
      .from('batches')
      .select('id, title, price_inr, validity_days, is_published')
      .eq('id', batchId)
      .maybeSingle();

    if (batchErr || !batch || batch.is_published === false) {
      return NextResponse.json(
        { error: 'Selected plan is not available.' },
        { status: 404 }
      );
    }

    const price = Number(batch.price_inr);
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: 'This plan does not require a UPI payment.' },
        { status: 400 }
      );
    }

    planMeta = {
      batch_id: batch.id,
      pass_key: null,
      plan_name: batch.title,
      amount_inr: price,
      validity_days: Math.max(1, Number(batch.validity_days) || 365),
    };
  }

  const { data: existingUtr } = await db
    .from('upi_payment_requests')
    .select('id')
    .eq('utr_number', utrNumber)
    .maybeSingle();

  if (existingUtr) {
    return NextResponse.json(
      { error: 'This UTR number has already been submitted.' },
      { status: 409 }
    );
  }

  const { data: profile } = await db
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle();

  const payload = {
    user_id: user.id,
    user_email: user.email || null,
    user_name:
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Student',
    ...planMeta,
    utr_number: utrNumber,
    status: 'pending',
  };

  const { data: created, error: insertErr } = await db
    .from('upi_payment_requests')
    .insert(payload)
    .select(
      'id, user_id, user_email, user_name, batch_id, pass_key, plan_name, amount_inr, validity_days, utr_number, status, admin_note, created_at'
    )
    .single();

  if (insertErr) {
    const code = String(insertErr.code || '');
    const msg = String(insertErr.message || '').toLowerCase();
    if (code === '23505' || msg.includes('duplicate') || msg.includes('unique')) {
      return NextResponse.json(
        { error: 'This UTR number has already been submitted.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Could not submit payment request. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, request: created },
    { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
  );
}
