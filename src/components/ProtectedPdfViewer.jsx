'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';

const TYPE_LABELS = {
  pyq: 'PYQ PDF',
  formula_sheet: 'Formula Sheet',
  revision_note: 'Revision Note',
};

export default function ProtectedPdfViewer({
  material,
  userDisplayName,
  userEmail,
}) {
  useEffect(() => {
    function handleContextMenu(e) {
      e.preventDefault();
    }

    function handleKeyDown(e) {
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 's' || key === 'p') {
          e.preventDefault();
        }
      }
    }

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const watermarkText = `${userDisplayName} • ${userEmail} • Null Mock`;
  const pdfSrc = `${material.pdf_url}#toolbar=0&navpanes=0`;

  return (
    <div className="no-print space-y-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="min-w-0">
          <Link
            href="/pyq"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to PYQ &amp; Notes Hub</span>
          </Link>
          <h1 className="mt-1.5 truncate text-lg font-bold text-white sm:text-xl">
            {material.title}
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            {[
              TYPE_LABELS[material.material_type] || 'PYQ PDF',
              material.exams?.name,
              material.year,
              material.subject,
              material.chapter_name,
            ]
              .filter(Boolean)
              .join(' • ')}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          <span>Protected Watermarked Viewer</span>
        </span>
      </div>

      {/* PDF Iframe with Diagonal Watermark Overlay */}
      <div className="relative h-[calc(100vh-13rem)] min-h-[620px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        {material.pdf_url ? (
          <iframe
            src={pdfSrc}
            title={material.title}
            className="h-full w-full bg-white"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center text-slate-400">
            <FileText className="h-10 w-10 text-slate-600" />
            <p className="mt-2 text-sm">PDF URL unavailable for this material.</p>
          </div>
        )}

        {/* Repeating Diagonal Non-Blocking Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex select-none flex-wrap items-center justify-center gap-12 overflow-hidden opacity-20"
        >
          {Array.from({ length: 18 }).map((_, idx) => (
            <span
              key={idx}
              className="-rotate-30 whitespace-nowrap font-mono text-sm font-bold tracking-wider text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] sm:text-base"
            >
              {watermarkText}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
