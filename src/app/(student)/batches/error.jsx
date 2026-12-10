'use client';

import RouteErrorState from '@/components/RouteErrorState';

export default function BatchesError({ reset }) {
  return (
    <RouteErrorState
      title="Could not load Batches"
      message="There was a temporary issue loading course plans. Please click Retry."
      onRetry={() => reset()}
    />
  );
}
