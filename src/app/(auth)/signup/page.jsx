import { Suspense } from 'react';
import AuthExperience from '@/components/AuthExperience';

export default function SignUpRoutePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FF]" />}>
      <AuthExperience initialMode="signup" />
    </Suspense>
  );
}
