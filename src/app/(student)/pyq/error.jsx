'use client';

import RouteErrorState from '@/components/RouteErrorState';

export default function PyqError({ reset }) {
  return (
    <RouteErrorState
      title="Could not load PYQ Library"
      message="There was a temporary issue loading previous year question papers. Please click Retry."
      onRetry={() => reset()}
    />
  );
}
