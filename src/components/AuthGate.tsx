'use client';

import { useRouter } from 'next/navigation';
import { X, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';

export function AuthGate() {
  const { authModalOpen, closeAuthModal, isLoggedIn } = useAuth();
  const { language } = useLanguage();
  const router = useRouter();

  if (!authModalOpen || isLoggedIn) return null;

  const navigateTo = (path: '/login' | '/signup') => {
    closeAuthModal();
    router.push(path);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gate-title"
    >
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-emerald-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-gate-title" className="text-lg font-black text-slate-900 dark:text-white">
              {language === 'hi' ? 'किसान खाते में प्रवेश करें' : 'Sign in to AgriMatter'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {language === 'hi'
                ? 'खाता बनाएं या अपने ईमेल और पासवर्ड से लॉग इन करें।'
                : 'Create an account or sign in with your email and password.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign-in dialog"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3">
          <Button type="button" size="lg" fullWidth onClick={() => navigateTo('/login')}>
            <UserCheck className="mr-2 h-5 w-5" aria-hidden="true" />
            {language === 'hi' ? 'लॉग इन' : 'Log in'}
          </Button>
          <Button type="button" variant="outline" size="lg" fullWidth onClick={() => navigateTo('/signup')}>
            <UserPlus className="mr-2 h-5 w-5" aria-hidden="true" />
            {language === 'hi' ? 'नया खाता बनाएं' : 'Create account'}
          </Button>
        </div>

        <button
          type="button"
          onClick={closeAuthModal}
          className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        >
          {language === 'hi' ? 'अतिथि के रूप में जारी रखें' : 'Continue as guest'}
        </button>
      </div>
    </div>
  );
}
