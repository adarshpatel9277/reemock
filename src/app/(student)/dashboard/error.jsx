'use client';

import RouteErrorState from '@/components/RouteErrorState';

export default function DashboardError({ reset }) {
  return (
    <RouteErrorState
      title="Could not load Dashboard"
      message="There was a temporary issue fetching your dashboard stats. Please click Retry."
      onRetry={() => reset()}
    />
  );
}
