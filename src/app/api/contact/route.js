import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/siteSettings';
import { SITE_NAME, SUPPORT_EMAIL } from '@/lib/site-config';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UTR_RE = /^\d{12}$/;
const ALLOWED_TOPICS = new Set([
  'Payment / UTR Verification',
  'Question Error Report',
  'Account & Password Help',
  'Refund Requests',
  'Feedback & Partnerships',
  'General Inquiry',
]);

export async function POST(request) {
  let supabase = null;
  let user = null;
  try {
    supabase = await createClient();
    const res = await supabase.auth.getUser();
    user = res?.data?.user ?? null;
  } catch {
    user = null;
  }

  const limited = checkRateLimit(request, {
    key: 'contact-submit',
    limit: 5,
    windowMs: 60_000,
    userId: user?.id || null,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return safeErrorResponse('Invalid request body.', 400);
  }

  const name = String(body?.name || '').trim().slice(0, 120);
  const email = String(body?.email || '').trim().toLowerCase().slice(0, 160);
  const topic = String(body?.topic || 'General Inquiry').trim();
  const message = String(body?.message || '').trim().slice(0, 3000);
  const utrNumber = String(body?.utrNumber || '').trim();

  if (name.length < 2) {
    return safeErrorResponse('Please enter your full name.', 400);
  }
  if (!EMAIL_RE.test(email)) {
    return safeErrorResponse('Please enter a valid email address.', 400);
  }
  if (!ALLOWED_TOPICS.has(topic)) {
    return safeErrorResponse('Please select a valid support topic.', 400);
  }
  if (message.length < 10) {
    return safeErrorResponse(
      'Please enter a message with at least 10 characters.',
      400
    );
  }
  if (utrNumber && !UTR_RE.test(utrNumber)) {
    return safeErrorResponse(
      'UTR number must be exactly 12 numeric digits.',
      400
    );
  }

  const settings = await getSiteSettings().catch(() => ({}));
  const supportEmail = settings?.support_email || SUPPORT_EMAIL;

  const subject = `[${SITE_NAME} Support] ${topic}${utrNumber ? ` — UTR ${utrNumber}` : ''}`;
  const emailBody = [
    `Name: ${name}`,
    `Registered Email: ${email}`,
    `Topic: ${topic}`,
    utrNumber ? `UTR Number: ${utrNumber}` : null,
    '',
    'Message:',
    message,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const mailtoUrl = `mailto:${encodeURIComponent(supportEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;

  // Attempt DB storage if a contact_messages table exists; otherwise return graceful mailto fallback.
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  if (db) {
    try {
      const { error } = await db.from('contact_messages').insert({
        user_id: user?.id || null,
        name,
        email,
        topic,
        utr_number: utrNumber || null,
        message,
        status: 'open',
      });
      if (!error) {
        return NextResponse.json(
          {
            ok: true,
            mode: 'saved',
            message:
              'Your message has been received. Our support team will reply within 24–48 business hours.',
          },
          { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
    } catch {
      // Fall through to mailto fallback below
    }
  }

  return NextResponse.json(
    {
      ok: true,
      mode: 'mailto',
      mailtoUrl,
      supportEmail,
      message: `Please click "Send via Email" below to send your message directly to ${supportEmail} so nothing gets missed.`,
    },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
  );
}
