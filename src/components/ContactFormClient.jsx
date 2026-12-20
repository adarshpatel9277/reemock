'use client';

import { useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Send } from 'lucide-react';

const TOPICS = [
  'Payment / UTR Verification',
  'Question Error Report',
  'Account & Password Help',
  'Refund Requests',
  'Feedback & Partnerships',
  'General Inquiry',
];

const UTR_RE = /^\d{12}$/;

export default function ContactFormClient({ supportEmail }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Payment / UTR Verification');
  const [utrNumber, setUtrNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  const showUtr =
    topic === 'Payment / UTR Verification' || topic === 'Refund Requests';

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setResult(null);

    const cleanUtr = utrNumber.trim();
    if (showUtr && cleanUtr && !UTR_RE.test(cleanUtr)) {
      setErrorMsg('Please enter a valid 12-digit numeric UTR number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          utrNumber: showUtr ? cleanUtr : '',
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not send your message. Please try again.');
        return;
      }

      setResult(data);
      if (data?.mode === 'saved') {
        setName('');
        setEmail('');
        setUtrNumber('');
        setMessage('');
      }
    } catch {
      setErrorMsg('Network error. Please email us directly at ' + supportEmail);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-7">
      <h2 className="text-lg font-extrabold text-[#0E1324]">
        Send a Support Message
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Include your registered email (and 12-digit UTR for payment help) so we can assist you faster.
      </p>

      {result ? (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">
                {result.mode === 'saved' ? 'Message Received' : 'Email Ready to Send'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                {result.message}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {result.mailtoUrl && (
                  <a
                    href={result.mailtoUrl}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                  >
                    <span>Send via Email</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100/60"
                >
                  Write Another Message
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Registered Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-topic"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Topic
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {showUtr && (
            <div>
              <label
                htmlFor="contact-utr"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                12-Digit UTR Number{' '}
                <span className="font-normal normal-case text-slate-400">(optional)</span>
              </label>
              <input
                id="contact-utr"
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="e.g. 435212345678"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 font-mono text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              required
              minLength={10}
              maxLength={3000}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help..."
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E65C00] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{submitting ? 'Preparing Message...' : 'Send Message'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
