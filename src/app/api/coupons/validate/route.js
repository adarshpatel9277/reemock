import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { validateCouponForPrice } from '@/lib/coupons';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    const { code, batchId } = await request.json();
    if (!code || !batchId) {
      return NextResponse.json(
        { valid: false, message: 'Coupon code and batchId are required.' },
        { status: 400 }
      );
    }

    const { data: batch, error: batchError } = await db
      .from('batches')
      .select('id, price_inr, is_published')
      .eq('id', batchId)
      .eq('is_published', true)
      .maybeSingle();

    if (batchError || !batch) {
      return NextResponse.json(
        { valid: false, message: 'Selected batch not found.' },
        { status: 404 }
      );
    }

    const result = await validateCouponForPrice(db, code, batch.price_inr);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { valid: false, message: 'Failed to validate coupon.' },
      { status: 500 }
    );
  }
}
