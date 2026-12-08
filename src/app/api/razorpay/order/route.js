import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { validateCouponForPrice } from '@/lib/coupons';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { batchId, couponCode } = await request.json();
    if (!batchId) {
      return NextResponse.json(
        { error: 'batchId is required' },
        { status: 400 }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    const { data: batch, error: batchError } = await db
      .from('batches')
      .select('id, title, price_inr, is_published')
      .eq('id', batchId)
      .eq('is_published', true)
      .maybeSingle();

    if (batchError || !batch) {
      return NextResponse.json({ error: 'Batch not found' }, { status: 404 });
    }

    const basePriceInr = Number(batch.price_inr);
    if (!Number.isFinite(basePriceInr) || basePriceInr <= 0) {
      return NextResponse.json(
        { error: 'Invalid batch price' },
        { status: 400 }
      );
    }

    let finalPriceInr = basePriceInr;
    let discountInr = 0;
    let appliedCouponId = null;
    let appliedCode = null;

    if (couponCode && String(couponCode).trim()) {
      const validation = await validateCouponForPrice(
        db,
        couponCode,
        basePriceInr
      );
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.message },
          { status: 400 }
        );
      }
      finalPriceInr = validation.finalPriceInr;
      discountInr = validation.discountInr;
      appliedCouponId = validation.couponId;
      appliedCode = validation.code;
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured' },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const amountPaise = Math.round(finalPriceInr * 100);
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `nm_${Date.now()}`,
      notes: {
        user_id: user.id,
        batch_id: batch.id,
        coupon_id: appliedCouponId || '',
        coupon_code: appliedCode || '',
      },
    });

    const { error: paymentInsertError } = await db
      .from('payments')
      .insert({
        user_id: user.id,
        batch_id: batch.id,
        razorpay_order_id: order.id,
        amount_inr: finalPriceInr,
        status: 'created',
      });

    if (paymentInsertError) {
      return NextResponse.json(
        { error: paymentInsertError.message || 'Failed to record payment order' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      keyId,
      finalPriceInr,
      discountInr,
      couponCode: appliedCode,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create Razorpay order' },
      { status: 500 }
    );
  }
}
