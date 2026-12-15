import PageSkeleton from '@/components/PageSkeleton';

export default function UniversityLoading() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <div className="h-16 border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <PageSkeleton variant="catalog" />
      </main>
    </div>
  );
}
