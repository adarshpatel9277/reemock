import Link from 'next/link';
import {
  Award,
  BadgeCheck,
  Building2,
  ChevronRight,
  Cpu,
  GraduationCap,
  Landmark,
  Layers,
  Shield,
  TrainFront,
} from 'lucide-react';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';

function toCatSlug(cat) {
  const raw = cat?.slug || cat?.name || '';
  return String(raw)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCategoryIcon(slug) {
  const s = String(slug || '').toLowerCase();
  if (s.includes('ssc')) return Landmark;
  if (s.includes('police')) return BadgeCheck;
  if (s.includes('rail')) return TrainFront;
  if (s.includes('bank')) return Building2;
  if (s.includes('upsc')) return Shield;
  if (s.includes('teach')) return GraduationCap;
  if (s.includes('defen')) return Award;
  if (s.includes('engin') || s.includes('med')) return Cpu;
  return Layers;
}

export default function ExamExplorerClient({ categories = [] }) {
  return (
    <div className="space-y-6">
      <ExplorerBreadcrumb items={[{ label: 'Exams' }]} />

      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
          <Layers className="h-3.5 w-3.5" />
          2026 Verified Competitive Exam Explorer
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          Choose Your Examination Category
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Drill down from Category → Exam → Subject → Topic-Wise Practice Tests.
        </p>
      </div>

      {categories.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const slug = toCatSlug(cat);
            const Icon = getCategoryIcon(slug);
            const examNames = (cat.exams || []).map((e) => e.name);

            return (
              <Link
                key={cat.id}
                href={`/exams/${slug}`}
                prefetch={false}
                className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition hover:border-[#FF6B00]/70 hover:bg-[#F3F8FF]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition-colors group-hover:border-[#FF6B00]/40 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]">
                      {(cat.exams || []).length} Exams
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                    {cat.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {examNames.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>Explore Exams</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-[#0E1324]">
            No competitive exam categories are available right now.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Categories will appear here once published in Admin Studio.
          </p>
        </div>
      )}
    </div>
  );
}
