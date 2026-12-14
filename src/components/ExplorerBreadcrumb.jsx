import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function ExplorerBreadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
            {isLast || !item.href ? (
              <span className="font-semibold text-[#0E1324]">{item.label}</span>
            ) : (
              <Link
                href={item.href}
                className="transition hover:text-[#FF6B00] hover:underline"
              >
                {item.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
