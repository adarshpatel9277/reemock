import PageSkeleton from '@/components/PageSkeleton';

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <PageSkeleton variant="catalog" />
      </div>
    </div>
  );
}
