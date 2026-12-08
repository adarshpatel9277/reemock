import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

function verifyWebhookSignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

export async function POST(request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event;
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
    const razorpayPaymentId = paymentEntity?.id || null;

    if (!razorpayOrderId) {
      return NextResponse.json({ received: true });
    }

    const admin = createAdminClient();

    if (eventType === 'payment.failed') {
      await admin
        .from('payments')
        .update({
          status: 'failed',
          razorpay_payment_id: razorpayPaymentId,
        })
        .eq('razorpay_order_id', razorpayOrderId);

      return NextResponse.json({ received: true });
    }

    if (eventType !== 'payment.captured' && eventType !== 'order.paid') {
      return NextResponse.json({ received: true });
    }

    const { data: payment, error: paymentErr } = await admin
      .from('payments')
      .select('id, user_id, batch_id, status')
      .eq('razorpay_order_id', razorpayOrderId)
      .single();

    if (paymentErr || !payment) {
      return NextResponse.json(
        { error: 'Payment record not found' },
        { status: 404 }
      );
    }

    const alreadyPaid = payment.status === 'paid';

    await admin
      .from('payments')
      .update({
        status: 'paid',
        razorpay_payment_id: razorpayPaymentId,
      })
      .eq('id', payment.id);

    const couponCodeFromNotes =
      paymentEntity?.notes?.coupon_code || orderEntity?.notes?.coupon_code;
    if (!alreadyPaid && couponCodeFromNotes) {
      const normalized = String(couponCodeFromNotes).trim().toUpperCase();
      const { data: coupon } = await admin
        .from('coupons')
        .select('id, used_count')
        .eq('code', normalized)
        .maybeSingle();
      if (coupon) {
        await admin
          .from('coupons')
          .update({ used_count: Number(coupon.used_count || 0) + 1 })
          .eq('id', coupon.id);
      }
    }

    const { data: batch } = await admin
      .from('batches')
      .select('id, validity_days')
      .eq('id', payment.batch_id)
      .single();

    const validityDays = Number(batch?.validity_days ?? 365);
    const now = new Date();
    const startsAt = now.toISOString();
    const expiresAt = new Date(
      now.getTime() + validityDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: existingEnrollment } = await admin
      .from('user_enrollments')
      .select('id')
      .eq('user_id', payment.user_id)
      .eq('batch_id', payment.batch_id)
      .maybeSingle();

    if (existingEnrollment) {
      await admin
        .from('user_enrollments')
        .update({
          payment_id: payment.id,
          starts_at: startsAt,
          expires_at: expiresAt,
        })
        .eq('id', existingEnrollment.id);
    } else {
      await admin.from('user_enrollments').insert({
        user_id: payment.user_id,
        batch_id: payment.batch_id,
        payment_id: payment.id,
        starts_at: startsAt,
        expires_at: expiresAt,
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: 'Webhook processing error' },
      { status: 500 }
    );
  }
}
