export function calculateCouponDiscount(priceInr, discountType, discountValue) {
  const basePrice = Number(priceInr);
  const value = Number(discountValue);

  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return { discountInr: 0, finalPriceInr: 0 };
  }

  let rawDiscount = 0;
  if (discountType === 'percent') {
    rawDiscount = Math.round((basePrice * Math.max(0, value)) / 100);
  } else {
    rawDiscount = Math.round(Math.max(0, value));
  }

  const finalPriceInr = Math.max(1, Math.round(basePrice - rawDiscount));
  const discountInr = Math.max(0, Math.round(basePrice - finalPriceInr));

  return { discountInr, finalPriceInr };
}

export async function validateCouponForPrice(db, code, priceInr) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    return {
      valid: false,
      discountInr: 0,
      finalPriceInr: Number(priceInr),
      couponId: null,
      code: null,
      message: 'Please enter a coupon code.',
    };
  }

  const { data: coupon, error } = await db
    .from('coupons')
    .select(
      'id, code, discount_type, discount_value, max_uses, used_count, expires_at, is_active'
    )
    .eq('code', normalizedCode)
    .maybeSingle();

  if (error) {
    return {
      valid: false,
      discountInr: 0,
      finalPriceInr: Number(priceInr),
      couponId: null,
      code: normalizedCode,
      message: error.message || 'Could not validate coupon.',
    };
  }

  if (!coupon || !coupon.is_active) {
    return {
      valid: false,
      discountInr: 0,
      finalPriceInr: Number(priceInr),
      couponId: null,
      code: normalizedCode,
      message: 'Invalid or inactive coupon code.',
    };
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
    return {
      valid: false,
      discountInr: 0,
      finalPriceInr: Number(priceInr),
      couponId: coupon.id,
      code: coupon.code,
      message: 'This coupon code has expired.',
    };
  }

  if (
    coupon.max_uses !== null &&
    coupon.max_uses !== undefined &&
    Number(coupon.used_count || 0) >= Number(coupon.max_uses)
  ) {
    return {
      valid: false,
      discountInr: 0,
      finalPriceInr: Number(priceInr),
      couponId: coupon.id,
      code: coupon.code,
      message: 'This coupon has reached its maximum usage limit.',
    };
  }

  const { discountInr, finalPriceInr } = calculateCouponDiscount(
    priceInr,
    coupon.discount_type,
    coupon.discount_value
  );

  return {
    valid: true,
    discountInr,
    finalPriceInr,
    couponId: coupon.id,
    code: coupon.code,
    message: `Applied ${coupon.code}: you save ₹${discountInr}!`,
  };
}
