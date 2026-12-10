'use client';

import RouteErrorState from '@/components/RouteErrorState';

export default function LeaderboardError({ reset }) {
  return (
    <RouteErrorState
      title="Could not load Leaderboard"
      message="All-India rankings took too long to respond. Please click Retry."
      onRetry={() => reset()}
    />
  );
}
