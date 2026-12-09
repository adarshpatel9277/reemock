'use client';

import { useState } from 'react';
import { CheckCircle2, Edit3, Plus, Tag, Trash2, X } from 'lucide-react';

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminCouponsClient({ initialCoupons = [] }) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [editingId, setEditingId] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState(20);
  const [maxUses, setMaxUses] = useState(100);
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function resetForm() {
    setEditingId(null);
    setCouponCode('');
    setDiscountType('percent');
    setDiscountValue(20);
    setMaxUses(100);
    setExpiresAt('');
    setIsActive(true);
  }

  function startEdit(c) {
    setEditingId(c.id);
    setCouponCode(c.code || '');
    setDiscountType(c.discount_type || 'percent');
    setDiscountValue(c.discount_value ?? 20);
    setMaxUses(c.max_uses ?? '');
    setExpiresAt(toDatetimeLocalValue(c.expires_at));
    setIsActive(c.is_active !== false);
    setStatusMsg('');
    setErrorMsg('');
  }

  async function handleSaveCoupon(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const payload = {
        code: couponCode.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: Number(discountValue),
        max_uses: maxUses ? Number(maxUses) : null,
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

      if (editingId) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === editingId ? result.coupon : c))
        );
        setStatusMsg(`Updated coupon "${result.coupon.code}".`);
      } else {
        setCoupons((prev) => [result.coupon, ...prev]);
        setStatusMsg(`Created coupon code "${result.coupon.code}".`);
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
          <span>Discount Coupons Manager</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create percentage or flat INR promo codes, set usage limits, edit
          expiry, and activate/deactivate anytime.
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
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0E1324]">
            {editingId ? 'Edit Coupon Code' : 'Create Coupon Code'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            required
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="CODE (e.g. LAUNCH50)"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-bold uppercase text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          >
            <option value="percent">Percent (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>

          <input
            type="number"
            required
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            placeholder="Discount Value"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <input
            type="number"
            min={1}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="Max Uses (optional)"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#FF6B00]"
            />
            Coupon Active
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Coupon'
                  : 'Create Coupon'}
            </span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-[#0E1324]">
            All Coupons ({coupons.length})
          </h2>
        </div>

        {coupons.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono font-extrabold text-[#0E1324]">
                      {c.code}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        c.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {c.discount_type === 'percent'
                      ? `${c.discount_value}% off`
                      : `₹${c.discount_value} flat off`}{' '}
                    • Used {c.used_count ?? 0}
                    {c.max_uses ? ` / ${c.max_uses}` : ''}
                    {c.expires_at
                      ? ` • Expires ${new Date(c.expires_at).toLocaleDateString('en-IN')}`
                      : ' • No expiry'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => toggleCouponActive(c)}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                  >
                    {c.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => deleteCoupon(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-6 text-center text-xs text-slate-500">
            No coupon codes created yet.
          </p>
        )}
      </div>
    </div>
  );
}
