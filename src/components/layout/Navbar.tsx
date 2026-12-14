'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bot,
  CalendarDays,
  ChevronDown,
  CloudSun,
  FlaskConical,
  Leaf,
  Menu,
  Moon,
  ShieldAlert,
  Sprout,
  Store,
  Stethoscope,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ProtectedLink } from '@/components/ProtectedLink';
import { useTheme } from '@/context/ThemeContext';

export const Navbar: React.FC = () => {
  const { t, language } = useLanguage();
  const { isLoggedIn, isAdmin, user, logout, openAuthModal } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { theme, toggleTheme, mounted } = useTheme();

  const navLinks = [
    { href: '/dashboard', label: t.nav.dashboard, icon: Sprout },
    { href: '/weather', label: t.nav.weather, icon: CloudSun },
    { href: '/mandi', label: t.nav.mandi, icon: Store },
    { href: '/crop-advisor', label: t.nav.cropAdvisor, icon: Leaf },
    { href: '/soil-health', label: t.nav.soilHealth, icon: FlaskConical },
    { href: '/fertilizer-guide', label: t.nav.fertilizerGuide, icon: Sprout },
    { href: '/ai-assistant', label: t.nav.aiAssistant, icon: Bot },
    { href: '/farm-plan', label: language === 'hi' ? 'खेत की योजना' : 'Farm plan', icon: CalendarDays },
    { href: '/crop-doctor', label: language === 'hi' ? 'फसल जांच' : 'Crop check', icon: Stethoscope },
    { href: '/admin', label: t.nav.admin, icon: ShieldAlert },
  ];
  const visibleNavLinks = navLinks.filter((link) => link.href !== '/admin' || isAdmin);
  const primaryHrefs = ['/dashboard', '/weather', '/mandi', '/crop-advisor'];
  const primaryNavLinks = visibleNavLinks.filter((link) => primaryHrefs.includes(link.href));
  const moreNavLinks = visibleNavLinks.filter((link) => !primaryHrefs.includes(link.href));
  const moreMenuActive = moreNavLinks.some((link) => isRouteActive(pathname, link.href));
  const moreLabel = language === 'hi' ? 'अधिक' : 'More';

  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen && !moreMenuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen, moreMenuOpen]);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      setMobileMenuOpen(false);
      router.replace('/login');
    } catch {
      setLogoutError('Could not sign out. Please try again.');
    }
  };

  const renderNavLink = (link: typeof navLinks[number], compact = false) => {
    const Icon = link.icon;
    const active = isRouteActive(pathname, link.href);

    return (
      <ProtectedLink
        key={link.href}
        href={link.href}
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          setMobileMenuOpen(false);
          setMoreMenuOpen(false);
        }}
        className={`flex items-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 ${
          compact ? 'min-h-11 px-3 py-2.5 text-sm' : 'min-h-10 px-2.5 py-2 text-[11px] 2xl:px-3 2xl:text-xs'
        } ${
          active
            ? 'bg-agri-green-100 text-agri-green-900 dark:bg-emerald-950 dark:text-emerald-200'
            : 'text-slate-700 hover:bg-emerald-50 hover:text-agri-green-900 dark:text-slate-200 dark:hover:bg-slate-800'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{link.label}</span>
      </ProtectedLink>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-100/80 bg-white/95 shadow-sm backdrop-blur-xl transition-colors dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 xl:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600" aria-label="AgriMatter home">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-emerald-200 bg-white p-0.5 shadow-sm">
              <Image
                src="/agrimatter-logo.jpg"
                alt=""
                width={40}
                height={40}
                className="h-full w-full object-contain"
                priority
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-black leading-tight tracking-tight text-agri-green-900 dark:text-emerald-300 sm:text-xl">AgriMatter</span>
              <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500 sm:block dark:text-slate-400">Smarter farming</span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 xl:flex">
            {primaryNavLinks.map((link) => renderNavLink(link))}
            {moreNavLinks.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  id="desktop-services-toggle"
                  aria-expanded={moreMenuOpen}
                  aria-controls="desktop-more-menu"
                  onClick={() => setMoreMenuOpen((open) => !open)}
                  className={`inline-flex min-h-10 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 2xl:px-3 ${
                    moreMenuOpen || moreMenuActive
                      ? 'bg-agri-green-100 text-agri-green-900 dark:bg-emerald-950 dark:text-emerald-200'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-agri-green-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{moreLabel}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {moreMenuOpen && (
                  <div
                    id="desktop-more-menu"
                    aria-labelledby="desktop-services-toggle"
                    className="absolute right-0 top-full z-50 mt-2 grid w-64 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    {moreNavLinks.map((link) => renderNavLink(link, true))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            <LanguageToggle />
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-agri-green-800 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:border-slate-700 dark:text-amber-300 dark:hover:bg-slate-800"
              aria-label={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {mounted && theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isLoggedIn ? (
              <>
                <Link
                  href="/profile"
                  className="flex min-h-10 max-w-40 items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 text-xs font-bold text-agri-green-900 transition-colors hover:bg-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-slate-800"
                >
                  <User className="h-4 w-4 shrink-0 text-agri-green-700" aria-hidden="true" />
                  <span className="truncate">{user?.full_name || t.nav.profile}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-10 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="min-h-10 rounded-xl bg-agri-green-700 px-4 text-xs font-bold text-white transition-colors hover:bg-agri-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 focus-visible:ring-offset-2"
              >
                {t.nav.login}
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 xl:hidden">
            <LanguageToggle />
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-agri-green-800 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:text-amber-300 dark:hover:bg-slate-800"
              aria-label={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {mounted && theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {logoutError && (
        <p role="alert" className="mx-auto max-w-7xl px-4 pb-2 text-right text-xs font-semibold text-red-700 sm:px-6 xl:px-8">
          {logoutError}
        </p>
      )}

      {mobileMenuOpen && (
        <div id="mobile-navigation" className="border-t border-slate-100 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-6 xl:hidden">
          <nav aria-label="Mobile navigation" className="mx-auto grid max-w-7xl grid-cols-2 gap-1.5 sm:grid-cols-3">
            {visibleNavLinks.map((link) => renderNavLink(link, true))}
          </nav>
          <div className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <User className="h-4 w-4 shrink-0 text-agri-green-700" aria-hidden="true" />
              <span className="max-w-[12rem] truncate">{user?.full_name || t.nav.profile}</span>
            </Link>
            {isLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-11 rounded-xl px-3 text-sm font-bold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
              >
                {t.nav.logout}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal();
                }}
                className="min-h-11 rounded-xl px-3 text-sm font-bold text-agri-green-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-slate-900"
              >
                {t.nav.login}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
