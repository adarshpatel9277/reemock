import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { hasServiceRoleKey } from '@/lib/supabase/admin';
import { computeExtendedExpiry } from '@/lib/enrollments';
import { logSecurityEvent } from '@/lib/audit-log';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_USER_PAGES = 20;

async function findAuthUserByEmail(db, targetEmail) {
  const normalized = targetEmail.toLowerCase();
  for (let page = 1; page <= MAX_USER_PAGES; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) {
      throw new Error(error.message || 'Failed to query auth users.');
    }
    const users = Array.isArray(data?.users) ? data.users : [];
    const match = users.find(
      (u) => String(u?.email || '').trim().toLowerCase() === normalized
    );
    if (match) return match;
    if (users.length < 1000) break;
  }
  return null;
}

export async function POST(request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required for manual pass grants.' },
      { status: 500 }
    );
  }

  const { user: adminUser, normalizedRole, db } = auth;

  const limited = checkRateLimit(request, {
    key: 'admin-pass-grant',
    limit: 30,
    windowMs: 60_000,
    userId: adminUser.id,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const passKey = String(body?.passKey || '').trim().toLowerCase();
  const parsedDays =
    body?.validityDays === '' || body?.validityDays === undefined || body?.validityDays === null
      ? 30
      : Number(body.validityDays);
  const validityDays = Math.floor(parsedDays);

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid student email address.' },
      { status: 400 }
    );
  }
  if (!passKey) {
    return NextResponse.json(
      { error: 'Please select a pass plan.' },
      { status: 400 }
    );
  }
  if (!Number.isFinite(validityDays) || validityDays < 1 || validityDays > 3650) {
    return NextResponse.json(
      { error: 'Validity days must be between 1 and 3650.' },
      { status: 400 }
    );
  }

  const { data: plan, error: planErr } = await db
    .from('pass_plans')
    .select('pass_key, title, is_active')
    .eq('pass_key', passKey)
    .maybeSingle();

  if (planErr || !plan || plan.is_active === false) {
    return NextResponse.json(
      { error: 'Selected pass plan was not found or is inactive.' },
      { status: 404 }
    );
  }

  let targetUser = null;
  try {
    targetUser = await findAuthUserByEmail(db, email);
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Could not look up student account.' },
      { status: 500 }
    );
  }

  if (!targetUser?.id) {
    return NextResponse.json(
      { error: `No registered account found for ${email}.` },
      { status: 404 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: existingPass } = await db
    .from('user_passes')
    .select('expires_at')
    .eq('user_id', targetUser.id)
    .eq('pass_key', plan.pass_key)
    .maybeSingle();

  const expiresAt = computeExtendedExpiry(
    existingPass?.expires_at,
    validityDays * 24
  );

  const { error: upsertErr } = await db.from('user_passes').upsert(
    {
      user_id: targetUser.id,
      pass_key: plan.pass_key,
      starts_at: nowIso,
      expires_at: expiresAt,
      source: 'admin_grant',
    },
    { onConflict: 'user_id,pass_key' }
  );

  if (upsertErr) {
    return safeErrorResponse('Failed to grant pass.', 500);
  }

  await logSecurityEvent(db, {
    actorId: adminUser.id,
    actorRole: normalizedRole,
    action: 'manual_pass_granted',
    targetType: 'user_pass',
    targetId: `${targetUser.id}:${plan.pass_key}`,
    outcome: 'success',
    summary: `Manually granted ${plan.title} (${validityDays} days)`,
    metadata: {
      target_user_id: targetUser.id,
      pass_key: plan.pass_key,
      validity_days: validityDays,
      source: 'admin_grant',
    },
  });

  return NextResponse.json(
    {
      ok: true,
      grant: {
        userId: targetUser.id,
        email: targetUser.email || email,
        passKey: plan.pass_key,
        planTitle: plan.title,
        validityDays,
        expiresAt,
        source: 'admin_grant',
      },
    },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
