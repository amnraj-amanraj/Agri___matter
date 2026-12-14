'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const publicPaths = new Set(['/', '/login', '/signup']);

export function AuthRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authReady, firebaseConfigured, isLoggedIn, isAdmin, authError } = useAuth();
  const isPublicRoute = publicPaths.has(pathname);

  useEffect(() => {
    if (isPublicRoute || !firebaseConfigured || !authReady) return;

    if (!isLoggedIn) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (pathname === '/admin' && !isAdmin) {
      router.replace('/dashboard');
    }
  }, [authReady, firebaseConfigured, isAdmin, isLoggedIn, isPublicRoute, pathname, router]);

  if (isPublicRoute) return children;

  if (!firebaseConfigured) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm font-semibold text-amber-950">
        Firebase is not configured. Add the public Firebase web-app settings described in the README to access farmer features.
      </div>
    );
  }

  if (!authReady || !isLoggedIn || (pathname === '/admin' && !isAdmin)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
        <span className="text-sm font-semibold text-agri-green-800">Checking your sign-in…</span>
      </div>
    );
  }

  if (authError) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-red-300 bg-red-50 p-5 text-sm font-semibold text-red-900">
        {authError}
      </div>
    );
  }

  return children;
}
