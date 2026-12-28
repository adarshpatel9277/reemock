import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { ALL_CACHE_TAGS } from '@/lib/cachedData';

const ALLOWED_TAGS = new Set(ALL_CACHE_TAGS);

function secretsMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''));
  const b = Buffer.from(String(expected || ''));
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request) {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: 'REVALIDATE_SECRET is not configured on the server.' },
      { status: 500 }
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  if (!secretsMatch(body?.secret, configuredSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawTags = body?.tags;
  let targetTags = [];
  if (!rawTags || rawTags === 'all' || (Array.isArray(rawTags) && rawTags.length === 0)) {
    targetTags = [...ALL_CACHE_TAGS];
  } else if (Array.isArray(rawTags)) {
    targetTags = Array.from(
      new Set(
        rawTags
          .map((t) => String(t || '').trim())
          .filter((t) => ALLOWED_TAGS.has(t))
      )
    );
    if (targetTags.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid cache tags provided.',
          allowedTags: ALL_CACHE_TAGS,
        },
        { status: 400 }
      );
    }
  } else {
    return NextResponse.json(
      { error: 'tags must be an array of strings or "all".' },
      { status: 400 }
    );
  }

  for (const tag of targetTags) {
    revalidateTag(tag, { expire: 0 });
  }

  if (
    targetTags.includes('site-settings') ||
    targetTags.includes('pass-plans') ||
    targetTags.includes('catalog')
  ) {
    revalidatePath('/', 'layout');
  } else {
    revalidatePath('/');
    revalidatePath('/exams', 'layout');
    revalidatePath('/university', 'layout');
    revalidatePath('/mocks');
    revalidatePath('/pyq');
    revalidatePath('/live');
  }

  return NextResponse.json({
    revalidated: true,
    tags: targetTags,
    timestamp: new Date().toISOString(),
  });
}
