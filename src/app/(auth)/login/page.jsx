import { Suspense } from 'react';
import AuthExperience from '@/components/AuthExperience';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FF]" />}>
      <AuthExperience initialMode="signin" />
    </Suspense>
  );
}
