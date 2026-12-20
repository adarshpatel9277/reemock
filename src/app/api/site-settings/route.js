import { NextResponse } from 'next/server';
import {
  getSiteSettings,
  LIVE_SETTINGS_CACHE_HEADERS,
} from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json(
    { settings },
    { headers: LIVE_SETTINGS_CACHE_HEADERS }
  );
}
