import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      couponCode,
    } = await request.json();

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (
      !verifyRazorpaySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        keySecret
      )
    ) {
      return NextResponse.json(
        { error: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: payment, error: paymentErr } = await admin
      .from('payments')
      .select('id, user_id, batch_id, status')
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (paymentErr || !payment) {
      return NextResponse.json(
        { error: 'Payment record not found' },
        { status: 404 }
      );
    }

    const alreadyPaid = payment.status === 'paid';

    if (!alreadyPaid) {
      await admin
        .from('payments')
        .update({
          status: 'paid',
          razorpay_payment_id,
        })
        .eq('id', payment.id);

      const { data: batch } = await admin
        .from('batches')
        .select('id, validity_days')
        .eq('id', payment.batch_id)
        .maybeSingle();

      const validityDays = Number(batch?.validity_days ?? 365);
      const now = new Date();
      const startsAt = now.toISOString();
      const expiresAt = new Date(
        now.getTime() + validityDays * 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: existingEnrollment } = await admin
        .from('user_enrollments')
        .select('id')
        .eq('user_id', user.id)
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
          user_id: user.id,
          batch_id: payment.batch_id,
          payment_id: payment.id,
          starts_at: startsAt,
          expires_at: expiresAt,
        });
      }

      if (couponCode && String(couponCode).trim()) {
        const normalizedCode = String(couponCode).trim().toUpperCase();
        const { data: coupon } = await admin
          .from('coupons')
          .select('id, used_count')
          .eq('code', normalizedCode)
          .maybeSingle();

        if (coupon) {
          await admin
            .from('coupons')
            .update({ used_count: Number(coupon.used_count || 0) + 1 })
            .eq('id', coupon.id);
        }
      }
    }

    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}
