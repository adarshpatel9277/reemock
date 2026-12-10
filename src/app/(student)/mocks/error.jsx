'use client';

import RouteErrorState from '@/components/RouteErrorState';

export default function MocksError({ reset }) {
  return (
    <RouteErrorState
      title="Could not load Mock Tests"
      message="There was a temporary issue fetching mock tests. Please click Retry."
      onRetry={() => reset()}
    />
  );
}
