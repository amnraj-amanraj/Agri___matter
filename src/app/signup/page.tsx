'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Eye, EyeOff, Lock, Mail, Phone, Sprout, User } from 'lucide-react';

export default function SignupPage() {
  const { t, language } = useLanguage();
  const { authReady, firebaseConfigured, isLoggedIn, signUpWithEmail } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (authReady && isLoggedIn && !accountCreated && !loading) router.replace('/dashboard');
  }, [accountCreated, authReady, isLoggedIn, loading, router]);

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMsg(null);

    if (fullName.trim().length < 2) {
      setStatusMsg({ type: 'error', text: 'Enter your full name.' });
      return;
    }
    if (!/^\d{10}$/.test(mobileNumber)) {
      setStatusMsg({ type: 'error', text: 'Enter a valid 10-digit Indian mobile number.' });
      return;
    }
    if (password.length < 6) {
      setStatusMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setStatusMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    const result = await signUpWithEmail(email, password, fullName, mobileNumber);

    if (result.success) {
      setAccountCreated(true);
      setStatusMsg({ type: 'success', text: result.message });
      window.setTimeout(() => router.replace('/onboarding'), 700);
    } else {
      setStatusMsg({ type: 'error', text: result.message });
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto flex min-h-[62vh] max-w-md flex-col justify-center space-y-6 py-8 sm:py-12">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-agri-green-600 to-agri-green-800 text-white shadow-lg shadow-emerald-900/15">
          <Sprout className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-black tracking-tight text-agri-green-900">
          {language === 'hi' ? 'नया किसान खाता बनाएं' : 'Create your farmer account'}
        </h1>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {language === 'hi' ? 'अपना नाम, ईमेल और मोबाइल नंबर दर्ज करें' : 'Register with your name, email, and mobile number'}
        </p>
      </div>

      <Card className="rounded-3xl border-emerald-100 bg-white shadow-xl shadow-emerald-950/5 dark:border-slate-700">
        {!firebaseConfigured && (
          <Alert type="error" className="mb-4">
            Add the Firebase web-app settings from the README to enable account registration.
          </Alert>
        )}
        {statusMsg && (
          <Alert type={statusMsg.type === 'success' ? 'info' : 'error'} className="mb-4">
            {statusMsg.text}
          </Alert>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label htmlFor="signup-full-name" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              Full name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="signup-full-name"
                name="name"
                type="text"
                autoComplete="name"
                minLength={2}
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full py-3 pl-10 pr-4 text-sm font-semibold shadow-sm focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="signup-email"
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
            <label htmlFor="signup-mobile" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              Mobile number (+91)
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="signup-mobile"
                name="tel-national"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="[0-9]{10}"
                maxLength={10}
                required
                value={mobileNumber}
                onChange={(event) => setMobileNumber(event.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full py-3 pl-10 pr-4 text-sm font-semibold shadow-sm focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="signup-password"
                name="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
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

          <div>
            <label htmlFor="signup-confirm-password" className="mb-1.5 block text-sm font-bold text-agri-green-900 dark:text-emerald-200">
              Confirm password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
              <input
                id="signup-confirm-password"
                name="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full py-3 pl-10 pr-12 text-sm font-semibold shadow-sm focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((visible) => !visible)}
                aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-emerald-50 hover:text-agri-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:hover:bg-slate-800"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" fullWidth disabled={loading || !firebaseConfigured}>
            <span>{loading ? 'Creating account…' : 'Create account'}</span>
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'hi' ? 'पहले से खाता है?' : 'Already registered?'}{' '}
            <Link href="/login" className="rounded-sm font-extrabold text-agri-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:text-emerald-300">
              {t.nav.login}
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
