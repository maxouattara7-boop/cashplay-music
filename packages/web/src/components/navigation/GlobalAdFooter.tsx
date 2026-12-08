'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export const GlobalAdFooter: React.FC = () => {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin') || pathname?.startsWith('/dashboard/artist')) {
    return null;
  }

  return (
    <div className="mt-16">
      {/* Encart publicitaire rectangulaire épuré */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[104px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-zinc-900/50 px-6 py-6 text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
            Espace Partenaire &amp; Régie
          </span>
          <p className="mt-1 text-sm sm:text-base font-bold text-gray-300">
            Votre publicité ici
          </p>
        </div>
      </div>

      {/* Pied de page horizontal Jodala Industry */}
      <footer className="mt-10 border-t border-white/10 bg-black/50 py-6">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-xs text-gray-400">
          <span className="font-semibold text-gray-300">
            © Jodala Industry 2026-2027 • Tous droits réservés
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a href="mailto:overlandgroupbf@gmail.com" className="hover:text-white transition">
              overlandgroupbf@gmail.com
            </a>
            <span>•</span>
            <a href="tel:+22656196345" className="hover:text-white transition">
              +226 56196345
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
