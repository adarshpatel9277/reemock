'use client';

import { Printer } from 'lucide-react';

export default function InvoicePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
      className="no-print inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
    >
      <Printer className="h-4 w-4" />
      <span>Download / Print PDF</span>
    </button>
  );
}
