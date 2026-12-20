import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
  isStaffRole,
} from '@/lib/supabase/admin';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, private' };

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const role = await getUserRole(supabase, user.id);
    const token = crypto.randomUUID();

    const { data: updated, error: updateErr } = await db
      .from('profiles')
      .update({ active_session_token: token })
      .eq('id', user.id)
      .select('id')
      .maybeSingle();

    if (updateErr) {
      return NextResponse.json(
        { error: 'Failed to update session lock.' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    if (!updated) {
      const { error: insertErr } = await db
        .from('profiles')
        .insert({ id: user.id, active_session_token: token });

      if (insertErr) {
        return NextResponse.json(
          { error: 'Failed to initialize session lock.' },
          { status: 500, headers: NO_STORE_HEADERS }
        );
      }
    }

    return NextResponse.json({ token, role }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: 'Failed to lock session' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function GET(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { valid: false, role: null },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const clientToken = request.headers.get('x-device-token') || '';
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    const { data: profile, error } = await db
      .from('profiles')
      .select('active_session_token, role')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { valid: true, role: null },
        { headers: NO_STORE_HEADERS }
      );
    }

    const role = profile?.role
      ? String(profile.role).trim().toLowerCase()
      : null;

    if (isStaffRole(role)) {
      return NextResponse.json(
        { valid: true, role },
        { headers: NO_STORE_HEADERS }
      );
    }

    const dbToken = profile?.active_session_token || '';
    const valid = Boolean(clientToken && dbToken && clientToken === dbToken);

    return NextResponse.json({ valid, role }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { valid: true, role: null },
      { headers: NO_STORE_HEADERS }
    );
  }
}
