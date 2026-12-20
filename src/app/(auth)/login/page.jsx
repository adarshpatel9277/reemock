import { Suspense } from 'react';
import AuthExperience from '@/components/AuthExperience';

export const metadata = {
  title: 'Sign In',
  description:
    'Sign in to ReeMock to access your mock tests, performance analytics, bookmarks, and active passes.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F8FF]" />}>
      <AuthExperience initialMode="signin" />
    </Suspense>
  );
}
