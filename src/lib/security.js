import { NextResponse } from 'next/server';

export const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, private',
};

const RATE_BUCKETS = new Map();
const MAX_BUCKETS = 5000;

function cleanupExpiredBuckets(nowMs) {
  if (RATE_BUCKETS.size < MAX_BUCKETS) return;
  for (const [k, v] of RATE_BUCKETS.entries()) {
    if (nowMs >= v.resetAt) RATE_BUCKETS.delete(k);
  }
}

function getClientIp(request) {
  const fwd = request?.headers?.get?.('x-forwarded-for') || '';
  if (fwd) return fwd.split(',')[0].trim();
  return request?.headers?.get?.('x-real-ip') || 'unknown';
}

/**
 * Lightweight per-user (or per-IP for anonymous) rate limiter.
 * shortcut: in-memory Map per server instance, upgrade to shared Redis/Upstash under multi-instance load.
 */
export function checkRateLimit(
  request,
  { key = 'api', limit = 30, windowMs = 60_000, userId = null } = {}
) {
  const nowMs = Date.now();
  cleanupExpiredBuckets(nowMs);

  const actor = userId ? `u:${userId}` : `ip:${getClientIp(request)}`;
  const bucketKey = `${key}:${actor}`;
  const current = RATE_BUCKETS.get(bucketKey);

  if (!current || nowMs >= current.resetAt) {
    RATE_BUCKETS.set(bucketKey, { count: 1, resetAt: nowMs + windowMs });
    return null;
  }

  if (current.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000));
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      {
        status: 429,
        headers: {
          ...PRIVATE_NO_STORE_HEADERS,
          'Retry-After': String(retryAfterSec),
        },
      }
    );
  }

  current.count += 1;
  return null;
}

const ALLOWED_ORIGINS = new Set([
  'https://www.reemock.site',
  'https://reemock.site',
  'https://reemock.vercel.app',
]);

/**
 * Validates Origin header against request Host and allowed ReeMock domains for state-changing routes.
 */
export function verifySameOrigin(request) {
  const origin = request?.headers?.get?.('origin');
  if (!origin) return true;

  let originHost = '';
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const reqHost = String(
    request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (reqHost && originHost === reqHost) return true;
  if (ALLOWED_ORIGINS.has(origin.toLowerCase())) return true;
  if (
    process.env.NODE_ENV !== 'production' &&
    (originHost.startsWith('localhost:') ||
      originHost === 'localhost' ||
      originHost.startsWith('127.0.0.1:'))
  ) {
    return true;
  }
  return false;
}

export function isSafeHttpUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return true;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    if (
      process.env.NODE_ENV !== 'production' &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function safeErrorResponse(
  fallback = 'Request failed. Please try again.',
  status = 500,
  headers = PRIVATE_NO_STORE_HEADERS
) {
  return NextResponse.json({ error: fallback }, { status, headers });
}
