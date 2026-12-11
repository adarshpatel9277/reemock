'use client';

import { useState } from 'react';
import { CheckCircle2, Edit3, Plus, Tag, Trash2, X } from 'lucide-react';
import AdminField from '@/components/AdminField';

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function buildCouponSummary(code, type, value, cap) {
  const cleanCode = String(code || '').trim().toUpperCase() || 'SAVE20';
  const val = Number(value) || 0;
  if (type === 'flat') {
    return `${cleanCode} — Flat ₹${val} OFF`;
  }
  const capNum = Number(cap);
  if (capNum > 0) {
    return `${cleanCode} — ${val}% OFF up to ₹${capNum}`;
  }
  return `${cleanCode} — ${val}% OFF`;
}

export default function AdminCouponsClient({ initialCoupons = [] }) {
  const [nowMs] = useState(() => Date.now());
  const [coupons, setCoupons] = useState(initialCoupons);
  const [editingId, setEditingId] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('20');
  const [maxDiscountInr, setMaxDiscountInr] = useState('100');
  const [maxUses, setMaxUses] = useState('100');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const previewSummary = buildCouponSummary(
    couponCode,
    discountType,
    discountValue,
    discountType === 'percent' ? maxDiscountInr : null
  );

  function resetForm() {
    setEditingId(null);
    setCouponCode('');
    setDiscountType('percent');
    setDiscountValue('20');
    setMaxDiscountInr('100');
    setMaxUses('100');
    setExpiresAt('');
    setIsActive(true);
  }

  function startEdit(c) {
    setEditingId(c.id);
    setCouponCode(c.code || '');
    setDiscountType(c.discount_type || 'percent');
    setDiscountValue(String(c.discount_value ?? 20));
    setMaxDiscountInr(
      c.max_discount_inr !== null && c.max_discount_inr !== undefined
        ? String(c.max_discount_inr)
        : ''
    );
    setMaxUses(
      c.max_uses !== null && c.max_uses !== undefined ? String(c.max_uses) : ''
    );
    setExpiresAt(toDatetimeLocalValue(c.expires_at));
    setIsActive(c.is_active !== false);
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveCoupon(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const capNum =
        discountType === 'percent' && maxDiscountInr !== ''
          ? Math.max(1, Number(maxDiscountInr) || 0)
          : null;

      const payload = {
        code: couponCode.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: Math.max(1, Number(discountValue) || 1),
        max_discount_inr: capNum,
        max_uses: maxUses !== '' ? Math.max(1, Number(maxUses) || 1) : null,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        is_active: isActive,
        ...(editingId ? {} : { used_count: 0 }),
      };

      const res = await fetch('/api/admin/batches', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'coupon',
          ...(editingId ? { id: editingId } : {}),
          payload,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result?.coupon) {
        setErrorMsg(result?.error || 'Failed to save coupon.');
        return;
      }

      const merged = {
        ...result.coupon,
        max_discount_inr:
          result.coupon.max_discount_inr ?? payload.max_discount_inr,
      };

      if (editingId) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === editingId ? merged : c))
        );
        setStatusMsg(`Updated coupon "${merged.code}".`);
      } else {
        setCoupons((prev) => [merged, ...prev]);
        setStatusMsg(`Created coupon code "${merged.code}".`);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function toggleCouponActive(coupon) {
    setBusyId(coupon.id);
    try {
      const res = await fetch('/api/admin/batches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'coupon',
          id: coupon.id,
          payload: { is_active: !coupon.is_active },
        }),
      });

      if (res.ok) {
        setCoupons((prev) =>
          prev.map((c) =>
            c.id === coupon.id ? { ...c, is_active: !c.is_active } : c
          )
        );
      }
    } finally {
      setBusyId('');
    }
  }

  async function deleteCoupon(coupon) {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    setBusyId(coupon.id);
    try {
      const res = await fetch(
        `/api/admin/batches?kind=coupon&id=${encodeURIComponent(coupon.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
        if (editingId === coupon.id) resetForm();
        setStatusMsg(`Deleted coupon "${coupon.code}".`);
      }
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
          <Tag className="h-6 w-6 text-[#FF6B00]" />
          <span>Discount Coupons</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create percentage or flat INR promo codes with discount caps, usage
          limits, and automatic expiry dates.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSaveCoupon}
        className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0E1324]">
              {editingId ? 'Edit Coupon Code' : 'Create Coupon Code'}
            </h2>
            <p className="text-xs text-slate-500">
              Promo codes apply cleanly on `/batches` checkout before payment.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-[#FFF7ED] px-3.5 py-1.5 text-xs font-extrabold text-[#FF6B00]">
              <Tag className="h-3.5 w-3.5" />
              <span>{previewSummary}</span>
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <AdminField
            label="Coupon Code"
            required
            helper="Automatically converted to uppercase letters and numbers."
          >
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="SAVE20"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField
            label="Discount Mode"
            helper="Choose percentage discount with cap or fixed rupee off."
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => setDiscountType('percent')}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                  discountType === 'percent'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                Percentage (%)
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('flat')}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                  discountType === 'flat'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                Flat Off (₹)
              </button>
            </div>
          </AdminField>

          <AdminField
            label={
              discountType === 'percent'
                ? 'Discount Percentage'
                : 'Flat Discount Amount'
            }
            required
            helper={
              discountType === 'percent'
                ? 'Percentage deducted from batch selling price.'
                : 'Fixed rupees deducted from batch selling price.'
            }
          >
            <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
              <span className="border-r border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-extrabold text-slate-700">
                {discountType === 'percent' ? '%' : '₹'}
              </span>
              <input
                type="number"
                min={1}
                max={discountType === 'percent' ? 99 : undefined}
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'percent' ? '20' : '100'}
                className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
              />
            </div>
          </AdminField>

          {discountType === 'percent' && (
            <AdminField
              label="Max Discount Cap (Optional)"
              helper="Maximum rupee savings allowed per order for percentage coupons."
            >
              <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <span className="border-r border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-extrabold text-slate-700">
                  ₹
                </span>
                <input
                  type="number"
                  min={1}
                  value={maxDiscountInr}
                  onChange={(e) => setMaxDiscountInr(e.target.value)}
                  placeholder="100 (optional)"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
                />
              </div>
            </AdminField>
          )}

          <AdminField
            label="Max Total Uses (Optional)"
            helper="Leave blank for unlimited redemptions across students."
          >
            <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="100"
                className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
              />
              <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                Uses
              </span>
            </div>
          </AdminField>

          <AdminField
            label="Expiry Date & Time (Optional)"
            helper="Automatically stops coupon redemptions after this timestamp."
          >
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField
            label="Coupon Status"
            helper="Inactive coupons remain saved without deleting redemption history."
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => setIsActive(true)}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setIsActive(false)}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                  !isActive
                    ? 'bg-slate-600 text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                Inactive
              </button>
            </div>
          </AdminField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Validated server-side at checkout; final payable amount is always ₹1 minimum.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#EA580C] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'Saving Coupon...'
                : editingId
                ? 'Update Coupon'
                : 'Save Coupon'}
            </span>
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-[#0E1324]">
            Configured Promo Codes ({coupons.length})
          </h2>
        </div>

        {coupons.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No discount coupons created yet. Use the form above to launch your
            first promo code.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Coupon Code</th>
                  <th className="px-6 py-3">Offer &amp; Cap</th>
                  <th className="px-6 py-3">Redemptions</th>
                  <th className="px-6 py-3">Expiry</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((coupon) => {
                  const isExpired =
                    coupon.expires_at &&
                    new Date(coupon.expires_at).getTime() <= nowMs;
                  return (
                    <tr key={coupon.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-6 py-4">
                        <span className="rounded-lg border border-orange-200 bg-[#FFF7ED] px-2.5 py-1 font-mono text-xs font-extrabold text-[#FF6B00]">
                          {coupon.code}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-[#0E1324] px-2.5 py-0.5 text-xs font-bold text-white">
                            {coupon.discount_type === 'percent'
                              ? `${coupon.discount_value}% OFF`
                              : `₹${coupon.discount_value} OFF`}
                          </span>
                          {coupon.discount_type === 'percent' &&
                            Number(coupon.max_discount_inr) > 0 && (
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                                Up to ₹{coupon.max_discount_inr}
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {coupon.used_count ?? 0}
                          {coupon.max_uses
                            ? ` / ${coupon.max_uses} Used`
                            : ' Used (Unlimited)'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {coupon.expires_at ? (
                          <span
                            className={`rounded-lg px-2.5 py-1 font-medium ${
                              isExpired
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isExpired ? 'Expired: ' : ''}
                            {new Date(coupon.expires_at).toLocaleDateString(
                              'en-IN',
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }
                            )}
                          </span>
                        ) : (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                            No Expiry
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          disabled={busyId === coupon.id}
                          onClick={() => toggleCouponActive(coupon)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                            coupon.is_active
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {coupon.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(coupon)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                            title="Edit coupon"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === coupon.id}
                            onClick={() => deleteCoupon(coupon)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            title="Delete coupon"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
