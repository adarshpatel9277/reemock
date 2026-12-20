'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';

const UTR_RE = /^\d{12}$/;

export default function UpiCheckoutModal({
  plan,
  batch,
  upiId: upiIdProp = '',
  upiPayeeName: upiPayeeNameProp = '',
  onClose,
  onSubmitted,
}) {
  const item = plan || batch;
  const upiId = String(upiIdProp || process.env.NEXT_PUBLIC_UPI_ID || '').trim();
  const payeeName =
    String(
      upiPayeeNameProp || process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock'
    ).trim() || 'ReeMock';

  const isPassPlan = Boolean(item?.pass_key);
  const amount = Number(item?.price_inr || 0);
  const planName = String(item?.title || 'ReeMock Pass').trim();
  const validityDays = Number(item?.validity_days) || (isPassPlan ? 30 : 365);
  const upiUri = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent('ReeMock ' + planName)}`
    : '';

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrError, setQrError] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState(null);

  useEffect(() => {
    if (!upiUri) return undefined;
    let cancelled = false;

    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 1,
      color: {
        dark: '#0E1324',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError(false);
        }
      })
      .catch(() => {
        if (!cancelled) setQrError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [upiUri]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  async function handleCopyUpi() {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleSubmitUtr(e) {
    e.preventDefault();
    setErrorMsg('');

    const cleanUtr = utr.trim();
    if (!UTR_RE.test(cleanUtr)) {
      setErrorMsg('Please enter a valid 12-digit UTR / transaction reference number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = isPassPlan
        ? { passKey: item.pass_key, utrNumber: cleanUtr }
        : { batchId: item.id, utrNumber: cleanUtr };

      const res = await fetch('/api/payments/upi-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not submit payment request. Please try again.');
        return;
      }

      setSubmittedRequest(data.request || { utr_number: cleanUtr, status: 'pending' });
      onSubmitted?.(data.request);
    } catch {
      setErrorMsg('Network error while submitting UTR. Please check your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/50 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upi-checkout-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
              <ShieldCheck className="h-3.5 w-3.5" />
              0% Fee • Direct UPI Payment
            </span>
            <h2
              id="upi-checkout-title"
              className="mt-2 text-lg font-extrabold text-[#0E1324] sm:text-xl"
            >
              {planName}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Exact Amount: <strong className="text-[#0E1324]">₹{amount}</strong> • Valid for{' '}
              {validityDays} Days
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close checkout modal"
            className="rounded-lg border border-transparent p-1.5 text-slate-400 transition hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Missing UPI config fallback */}
        {!upiId ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
              <QrCode className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm font-bold text-[#0E1324]">
              UPI payments are being configured. Please check back shortly.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Free mock tests and PYQs remain unlocked for practice.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        ) : submittedRequest ? (
          /* Confirmation State */
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold text-[#0E1324]">
              Payment Submitted — Pending Verification
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-600">
              Your pass will be unlocked shortly once your UTR is verified.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs">
              <span className="font-semibold text-slate-500">UTR:</span>
              <span className="font-mono font-bold text-[#0E1324]">
                {submittedRequest.utr_number}
              </span>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-[#0E1324] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Active QR + UTR Submission View */
          <div className="mt-5 space-y-5">
            {/* Step 1: Pay via QR or Deep Link */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Step 1: Pay ₹{amount} via any UPI App
              </p>

              <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col items-center rounded-xl border border-[#E2E8F0] bg-white p-3">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR code for ${payeeName} ₹${amount}`}
                      width={176}
                      height={176}
                      className="h-44 w-44 rounded-lg"
                    />
                  ) : qrError ? (
                    <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-[#F8FAFC] p-3 text-center text-xs font-medium text-slate-500">
                      Use the UPI ID or button below to pay.
                    </div>
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-[#F8FAFC] text-slate-400">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  )}
                  <p className="mt-2 text-xs font-extrabold text-[#0E1324]">
                    ₹{amount} • {payeeName}
                  </p>
                </div>

                <div className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      UPI ID
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-bold text-[#0E1324]">
                        {upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy UPI ID</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <a
                    href={upiUri}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:text-sm"
                  >
                    <ExternalLink className="h-4 w-4 text-[#FF6B00]" />
                    <span>Pay via UPI App</span>
                  </a>

                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Supports PhonePe, Google Pay, Paytm, BHIM, and all UPI apps. Zero gateway charges.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2: Submit 12-Digit UTR */}
            <form onSubmit={handleSubmitUtr} className="space-y-3">
              <div>
                <label
                  htmlFor="upi-utr-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
                >
                  Step 2: Enter 12-Digit UTR / Transaction Reference Number
                </label>
                <input
                  id="upi-utr-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={12}
                  value={utr}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 12);
                    setUtr(digitsOnly);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="e.g. 412345678901"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-sm font-semibold tracking-wider text-[#0E1324] placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Find this 12-digit number in your PhonePe / GPay / Paytm payment receipt.
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting UTR...</span>
                  </>
                ) : (
                  <span>Submit Payment for Verification</span>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
