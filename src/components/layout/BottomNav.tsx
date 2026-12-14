'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { Home, CloudSun, Leaf, Bot, User } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { t } = useLanguage();
  const pathname = usePathname();

  const items = [
    { href: '/dashboard', label: t.nav.home, icon: Home },
    { href: '/weather', label: t.nav.weather, icon: CloudSun },
    { href: '/crop-advisor', label: t.nav.cropAdvisor, icon: Leaf },
    { href: '/ai-assistant', label: t.nav.aiAssistant, icon: Bot },
    { href: '/profile', label: t.nav.profile, icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-agri-green-600 ${
                isActive
                  ? 'font-bold text-agri-green-800 dark:text-emerald-300'
                  : 'font-medium text-slate-500 hover:text-agri-green-700 dark:text-slate-400 dark:hover:text-emerald-300'
              }`}
            >
              <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-emerald-100 dark:bg-emerald-950' : ''}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="max-w-full truncate text-[10px] tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
