'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { PhoneCall, Shield, HelpCircle, Users, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const teamMembers = [
    { name: 'Biswas Bhatt', role: 'Team Leader', initials: 'BB', tone: 'from-amber-400 to-orange-500' },
    { name: 'Aman Raj', role: 'Lead Programmer', initials: 'AR', tone: 'from-sky-400 to-blue-600' },
    { name: 'Vanshika Kaushik', role: 'Second Lead Programmer', initials: 'VK', tone: 'from-emerald-400 to-teal-600' },
    { name: 'Aaditya Pachauli', role: 'Researcher', initials: 'AP', tone: 'from-violet-400 to-indigo-600' },
    { name: 'Anshika', role: 'Presentation & Documentation', initials: 'A', tone: 'from-rose-400 to-pink-600' },
    { name: 'Bhavya', role: 'Presentation & Documentation', initials: 'B', tone: 'from-lime-400 to-green-600' },
  ];

  return (
    <footer className="border-t border-emerald-800 bg-[#0d3b2e] pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] text-white lg:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          
          {/* Col 1 - Logo & Tagline */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 rounded-xl bg-white p-0.5 border border-emerald-400 overflow-hidden flex items-center justify-center">
                <Image
                  src="/agrimatter-logo.jpg"
                  alt="AgriMatter Logo"
                  width={40}
                  height={40}
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-xl font-black text-white tracking-tight">AgriMatter</span>
            </div>
            <p className="text-xs text-amber-100/80 leading-relaxed">
              {t.tagline}
            </p>
            <p className="text-[11px] text-emerald-300 font-medium">
              Smarter Farming. Brighter Tomorrow. Empowering Small & Marginal Farmers in India.
            </p>
          </div>

          {/* Col 2 */}
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">Quick Services</h4>
            <ul className="space-y-2.5 text-sm text-emerald-50/90">
              <li><Link href="/weather" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Weather & Irrigation Advisories</Link></li>
              <li><Link href="/mandi" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Official Mandi Prices</Link></li>
              <li><Link href="/crop-advisor" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Crop Suitability Calculator</Link></li>
              <li><Link href="/soil-health" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Soil pH & NPK Analysis</Link></li>
              <li><Link href="/fertilizer-guide" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Stage-Wise Fertilizer Guide</Link></li>
              <li><Link href="/ai-assistant" className="rounded-sm transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Kisan AI Assistant</Link></li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">Kisan Helpline</h4>
            <div className="space-y-3 text-sm text-emerald-50/90">
              <div className="flex items-center space-x-2">
                <PhoneCall className="w-4 h-4 text-emerald-400" />
                <span>Kisan Call Center: 1800-180-1551</span>
              </div>
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-emerald-400" />
                <span>Support: support@agrimatter.in</span>
              </div>
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>Soil Testing Labs Nearby</span>
              </div>
            </div>
          </div>

          {/* Col 4 - Safety Disclaimer */}
          <div className="rounded-2xl border border-emerald-700 bg-white/[0.06] p-4">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-200">Safety Disclaimer</h4>
            <p className="text-xs leading-relaxed text-emerald-50/90">
              {t.common.fertilizerDisclaimer}
            </p>
          </div>

        </div>

        {/* Team Credits */}
        <section className="team-showcase relative mb-8 overflow-hidden rounded-2xl border border-emerald-500/20 bg-white/[0.04] p-4 sm:p-5">
          <div className="absolute -right-16 -top-20 w-48 h-48 rounded-full border border-amber-300/10 team-orbit" />
          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
                <span className="team-signal-dot" />
                <Sparkles className="w-3.5 h-3.5" />
                Built with purpose
              </div>
              <h3 className="text-lg font-black text-white sm:text-xl">Meet the AgriMatter Team</h3>
              <p className="mt-1 text-xs text-emerald-50/70">The people bringing smarter farming support to life.</p>
            </div>
            <Users className="hidden sm:block w-8 h-8 text-emerald-300/60" />
          </div>
          <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {teamMembers.map((member, index) => (
              <div
                key={member.name}
                className="team-credit-card group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 transition-colors hover:bg-white/[0.1]"
                style={{ '--team-delay': `${index * 120}ms` } as React.CSSProperties}
              >
                <div className={`team-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${member.tone} text-xs font-black text-white shadow-lg`}>
                  {member.initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-white">{member.name}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-emerald-800 pt-5 text-xs text-emerald-100/70 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} AgriMatter Decision Support System. Smarter Farming. Brighter Tomorrow.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/admin" className="hover:text-white hover:underline">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
