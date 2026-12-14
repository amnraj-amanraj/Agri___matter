'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';

export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div role="group" aria-label="Select language" className="inline-flex shrink-0 items-center rounded-xl border border-emerald-200 bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`flex min-h-9 items-center rounded-lg px-2 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 sm:px-2.5 ${
          language === 'en'
            ? 'bg-agri-green-700 text-white'
            : 'text-slate-600 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
        aria-label="Switch to English"
      >
        <span className="sm:hidden">EN</span>
        <span className="hidden sm:inline">English</span>
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        aria-pressed={language === 'hi'}
        className={`flex min-h-9 items-center rounded-lg px-2 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 sm:px-2.5 ${
          language === 'hi'
            ? 'bg-agri-green-700 text-white'
            : 'text-slate-600 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
        aria-label="Switch to Hindi"
      >
        <span>हिंदी</span>
      </button>
    </div>
  );
};
