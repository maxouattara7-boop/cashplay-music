'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { apiFetch } from '../../lib/api';

export const GlobalAdFooter: React.FC = () => {
  const pathname = usePathname();
  const [activeAd, setActiveAd] = useState<{ imageUrl: string; targetUrl?: string | null } | null>(
    null
  );

  useEffect(() => {
    apiFetch<{ ad: any }>('/api/v1/ads/active', { token: null })
      .then((res) => {
        if (res.ad?.imageUrl) setActiveAd(res.ad);
      })
      .catch(() => null);
  }, [pathname]);

  if (
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/dashboard/artist') ||
    pathname?.startsWith('/dashboard/label')
  ) {
    return null;
  }

  return (
    <div className="mt-16">
      {/* Encart publicitaire rectangulaire agrandi (2x hauteur) */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {activeAd ? (
          activeAd.targetUrl ? (
            <a
              href={activeAd.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-2xl border border-white/15 bg-zinc-900/60"
            >
              <img
                src={activeAd.imageUrl}
                alt="Publicité CashPlay"
                className="h-[210px] w-full object-cover"
              />
            </a>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-zinc-900/60">
              <img
                src={activeAd.imageUrl}
                alt="Publicité CashPlay"
                className="h-[210px] w-full object-cover"
              />
            </div>
          )
        ) : (
          <div className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-zinc-900/50 px-6 py-8 text-center">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
              Espace Partenaire &amp; Régie
            </span>
            <p className="mt-1.5 text-base sm:text-lg font-bold text-gray-300">
              Votre publicité ici
            </p>
          </div>
        )}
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
