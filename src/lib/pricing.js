/**
 * Computes rounded percentage savings when Original MRP exceeds final Batch Price.
 */
export function getBatchDiscountPercent(priceInr, mrpInr) {
  const price = Number(priceInr || 0);
  const mrp = Number(mrpInr || 0);
  if (!Number.isFinite(mrp) || mrp <= 0 || mrp <= price) return 0;
  return Math.max(1, Math.min(99, Math.round(((mrp - price) / mrp) * 100)));
}

/**
 * Returns normalized feature bullet points for a batch, falling back to clean defaults.
 */
export function getBatchFeaturesList(batch) {
  if (Array.isArray(batch?.features)) {
    const cleaned = batch.features
      .map((item) => String(item || '').trim())
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }

  if (batch?.plan_type === 'all_access_pass') {
    return [
      'Unlimited access to all published exam batches & test series',
      'Full-length bilingual (EN & HI) CBT mock tests',
      'Question-based PYQs, formula sheets & detailed solutions',
      'All-India rank predictor, topper comparison & analytics',
    ];
  }

  return [
    'Full-length & sectional mock tests aligned to latest pattern',
    'Complete bilingual (EN & HI) solutions with accuracy breakdown',
    'Unlimited re-attempts of wrong & skipped questions',
    'Instant scorecard, percentile & weak-section insights',
  ];
}
