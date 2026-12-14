'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';

function getSafeNextPath(value?: string): string {
  if (!value) return '/dashboard';
  try {
    const path = decodeURIComponent(value);
    if (path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\')) return path;
  } catch {
    return '/dashboard';
  }
  return '/dashboard';
}

export default function LoginPage({ searchParams }: { searchParams?: { next?: string } }) {
  const { t, language } = useLanguage();
  const { authReady, authError, firebaseConfigured, isLoggedIn, loginWithEmail, sendPasswordResetEmail } = useAuth();
  const router = useRouter();
  const nextPath = getSafeNextPath(searchParams?.next);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (authReady && isLoggedIn) router.replace(nextPath);
  }, [authReady, isLoggedIn, nextPath, router]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    const result = await loginWithEmail(email, password);
    setLoading(false);

    if (result.success) {
      router.replace(nextPath);
    } else {
      setStatusMsg({ type: 'error', text: result.message });
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      setStatusMsg({
        type: 'error',
        text: language === 'hi' ? 'पहले अपना ईमेल पता दर्ज करें।' : 'Enter your email address first.',
      });
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    const result = await sendPasswordResetEmail(email);
    setLoading(false);
    setStatusMsg({
      type: result.success ? 'success' : 'error',
      text: result.message,
    });
  };

  return (
    <div className="mx-auto flex min-h-[62vh] max-w-md flex-col justify-center space-y-6 py-8 sm:py-12">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-emerald-200 bg-white p-1 shadow-lg shadow-emerald-900/10">
          <Image
            src="/agrimatter-logo.jpg"
            alt="AgriMatter Logo"
            width={64}
            height={64}
            className="h-full w-full object-contain"
          />
        </div>
        <h1 className="text-3xl font-black tracking-tight text-agri-green-900">
          {language === 'hi' ? 'किसान खाता लॉग इन' : 'Farmer Login'}
        </h1>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {language === 'hi' ? 'ईमेल और पासवर्ड से लॉग इन करें' : 'Sign in with your email and password'}
        </p>
      </div>

      <Card className="rounded-3xl border-emerald-100 bg-white shadow-xl shadow-emerald-950/5 dark:border-slate-700">
        {!firebaseConfigured && (
          <Alert type="error" className="mb-4">
            Add the Firebase web-app settings from the README to enable account sign-in.
          </Alert>
        )}
        {authError && (
          <Alert type="error" className="mb-4">
            {authError}
          </Alert>
        )}
        {statusMsg && (
          <Alert type={statusMsg.type === 'success' ? 'info' : 'error'} className="mb-4">
            {statusMsg.text}
          </Alert>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              {language === 'hi' ? 'ईमेल पता' : 'Email address'}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full py-3 pl-10 pr-4 text-sm font-semibold shadow-sm focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              {language === 'hi' ? 'पासवर्ड' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full py-3 pl-10 pr-12 text-sm font-semibold shadow-sm focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-emerald-50 hover:text-agri-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:hover:bg-slate-800"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={loading}
              className="min-h-11 rounded-lg px-2 text-sm font-bold text-agri-green-800 hover:underline disabled:opacity-50 dark:text-emerald-300"
            >
              Forgot password?
            </button>
          </div>

          <Button type="submit" size="lg" fullWidth disabled={loading || !firebaseConfigured}>
            <ShieldCheck className="w-5 h-5 mr-2" aria-hidden="true" />
            <span>{loading ? 'Signing in…' : 'Sign in'}</span>
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'hi' ? 'नया खाता बनाना चाहते हैं?' : "Don't have an account?"}{' '}
            <Link href="/signup" className="rounded-sm font-extrabold text-agri-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:text-emerald-300">
              {t.nav.signup}
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
