import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UTR_RE = /^\d{12}$/;

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in before submitting a payment.' },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const batchId = String(body?.batchId || '').trim();
  const utrNumber = String(body?.utrNumber || '').trim();

  if (!UUID_RE.test(batchId)) {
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

  // Authoritative lookup: never trust price, plan name, or validity from client input.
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

  const authoritativeAmount = Number(batch.price_inr);
  if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
    return NextResponse.json(
      { error: 'This plan does not require a UPI payment.' },
      { status: 400 }
    );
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
    batch_id: batch.id,
    plan_name: batch.title,
    amount_inr: authoritativeAmount,
    validity_days: Math.max(1, Number(batch.validity_days) || 365),
    utr_number: utrNumber,
    status: 'pending',
  };

  const { data: created, error: insertErr } = await db
    .from('upi_payment_requests')
    .insert(payload)
    .select(
      'id, user_id, user_email, user_name, batch_id, plan_name, amount_inr, validity_days, utr_number, status, admin_note, created_at'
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

  return NextResponse.json({ ok: true, request: created }, { status: 201 });
}
