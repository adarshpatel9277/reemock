'use client';

import { Printer } from 'lucide-react';

export default function InvoicePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
    >
      <Printer className="h-4 w-4" />
      <span>Download / Print PDF</span>
    </button>
  );
}
