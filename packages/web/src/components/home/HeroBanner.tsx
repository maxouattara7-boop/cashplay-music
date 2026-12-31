'use client';

import React, { useState, useEffect } from 'react';
import { Play, Smartphone } from 'lucide-react';
import { getAndroidApkDownloadUrl } from '../../lib/api';
import { IosInstallGuideModal } from '../navigation/IosInstallGuideModal';
import { useLanguage } from '../../context/LanguageContext';

interface HeroBannerProps {
  onExploreClick: () => void;
  onDistributeClick?: () => void;
}

const HERO_SLIDES = [
  {
    label: 'Au bureau',
    image: '/images/hero-office.jpg',
  },
  {
    label: 'Au sport',
    image: '/images/hero-jogging.jpg',
  },
  {
    label: 'En détente',
    image: '/images/hero-meditation.jpg',
  },
  {
    label: 'En soirée',
    image: '/images/hero-party.jpg',
  },
];

export const HeroBanner: React.FC<HeroBannerProps> = ({ onExploreClick }) => {
  const { t } = useLanguage();
  const [slideIdx, setSlideIdx] = useState(0);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];

  return (
    <section className="keep-dark relative overflow-hidden rounded-3xl bg-zinc-950 p-5 sm:p-12 border border-white/10 shadow-2xl">
      {/* Carrousel d'arrière-plan (rotation toutes les 5 secondes) */}
      <img
        src={currentSlide.image}
        alt={currentSlide.label}
        className="absolute inset-0 h-full w-full object-cover opacity-35 transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-[#006B2E]/35" />

      <div className="relative z-10 max-w-3xl">
        <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight tracking-tight">
          {t('Écoutez. Soutenez.', 'Listen. Support.')}{' '}
          <span className="text-[#008A3B]">{t('Vibrez.', 'Vibe.')}</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-gray-200 font-medium">
          {t('« La musique prend de la valeur. »', '“Music gains value.”')}
        </p>
        <p className="mt-2 text-xs sm:text-sm text-gray-300 max-w-xl leading-relaxed">
          {t(
            'Découvrez les meilleurs sons, EPs et albums africains. Écoutez des extraits de 30 secondes et achetez vos morceaux favoris par ',
            'Discover the best African tracks, EPs, and albums. Listen to 30-second previews and buy your favorite songs via '
          )}
          <strong>Orange Money, Moov Money, Wave</strong>{' '}
          {t('ou carte bancaire.', 'or bank card.')}
        </p>

        {/* Boutons d'action */}
        <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
          <button
            onClick={onExploreClick}
            className="flex items-center justify-center gap-2.5 rounded-full bg-[#008A3B] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xl shadow-[#008A3B]/40 hover:bg-[#006B2E] hover:scale-105 transition"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{t('Écouter le Catalogue', 'Explore Catalog')}</span>
          </button>

          <a
            href={getAndroidApkDownloadUrl()}
            download="CashPlay-Music.apk"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-full bg-zinc-900/90 px-5 py-3 text-xs sm:text-sm font-semibold text-white border border-[#008A3B]/40 hover:bg-[#008A3B]/20 transition"
          >
            <Smartphone className="h-4 w-4 text-[#008A3B]" />
            <span>{t("Télécharger l'App Android", 'Download Android App')}</span>
          </a>

          <button
            type="button"
            onClick={() => setIosGuideOpen(true)}
            className="flex items-center justify-center gap-2 rounded-full bg-zinc-900/90 px-5 py-3 text-xs sm:text-sm font-semibold text-white border border-white/20 hover:bg-white/15 transition"
          >
            <Smartphone className="h-4 w-4 text-blue-400" />
            <span>{t('Installer sur iPhone/iPad', 'Install on iPhone/iPad')}</span>
          </button>
        </div>

        <IosInstallGuideModal isOpen={iosGuideOpen} onClose={() => setIosGuideOpen(false)} />

        {/* Indicateurs du carrousel */}
        <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between gap-4 text-xs text-gray-300">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#008A3B]" />
            <span>
              {t(
                'Vente Directe Mobile Money • Écoute hors-ligne sur Android',
                'Direct Mobile Money Sales • Offline listening on Android'
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.label}
                type="button"
                aria-label={slide.label}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slideIdx ? 'w-5 bg-[#008A3B]' : 'w-1.5 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
