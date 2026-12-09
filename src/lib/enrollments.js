export function computeExtendedExpiry(existingExpiresAt, hoursToAdd, nowMs = Date.now()) {
  const existingMs = existingExpiresAt ? new Date(existingExpiresAt).getTime() : 0;
  const baseMs = Number.isFinite(existingMs) && existingMs > nowMs ? existingMs : nowMs;
  const nextMs = baseMs + Number(hoursToAdd) * 60 * 60 * 1000;
  return new Date(nextMs).toISOString();
}

export function computeGstBreakdown(totalAmountInr) {
  const totalPaid = Math.max(0, Number(totalAmountInr || 0));
  const baseAmount = Number((totalPaid / 1.18).toFixed(2));
  const gstAmount = Number((totalPaid - baseAmount).toFixed(2));
  return { totalPaid, baseAmount, gstAmount };
}

export async function ensureAllAccessBatch(admin) {
  const { data: existingPass } = await admin
    .from('batches')
    .select('id, title')
    .eq('plan_type', 'all_access_pass')
    .eq('is_published', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existingPass) {
    return existingPass;
  }

  const { data: anyPass } = await admin
    .from('batches')
    .select('id, title')
    .eq('plan_type', 'all_access_pass')
    .limit(1)
    .maybeSingle();

  if (anyPass) {
    return anyPass;
  }

  const { data: created, error } = await admin
    .from('batches')
    .insert({
      exam_id: null,
      title: 'Null Mock All-Access Pass',
      slug: `all-access-pass-${Date.now()}`,
      plan_type: 'all_access_pass',
      description: 'Unlimited access to all exam mock tests, PYQ PDFs, and notes.',
      price_inr: 499,
      validity_days: 365,
      is_published: true,
    })
    .select('id, title')
    .single();

  if (error || !created) {
    throw new Error(error?.message || 'Could not initialize All-Access Pass batch');
  }

  return created;
}

export async function extendUserEnrollmentByHours(
  admin,
  userId,
  batchId,
  hoursToAdd
) {
  const nowIso = new Date().toISOString();
  const { data: existing } = await admin
    .from('user_enrollments')
    .select('id, expires_at')
    .eq('user_id', userId)
    .eq('batch_id', batchId)
    .maybeSingle();

  const nextExpiresAt = computeExtendedExpiry(existing?.expires_at, hoursToAdd);

  if (existing) {
    const { error } = await admin
      .from('user_enrollments')
      .update({
        starts_at: nowIso,
        expires_at: nextExpiresAt,
      })
      .eq('id', existing.id);

    if (error) {
      throw new Error(error.message);
    }
  } else {
    const { error } = await admin.from('user_enrollments').insert({
      user_id: userId,
      batch_id: batchId,
      payment_id: null,
      starts_at: nowIso,
      expires_at: nextExpiresAt,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  return nextExpiresAt;
}
