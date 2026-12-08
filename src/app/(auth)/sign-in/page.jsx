import { Suspense } from 'react';
import AuthForm from '@/components/AuthForm';

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <AuthForm mode="signin" />
    </Suspense>
  );
}
