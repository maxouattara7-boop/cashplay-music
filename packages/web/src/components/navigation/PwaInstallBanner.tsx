'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { IosInstallGuideModal } from './IosInstallGuideModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'cashplay_pwa_banner_dismissed_at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Enregistrement du Service Worker pour activer beforeinstallprompt sur Android
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    // Vérifier si l'utilisateur a déjà fermé la notification récemment
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
        return;
      }
    } catch {
      // Ignore si localStorage indisponible
    }

    const ua = window.navigator.userAgent || '';
    const isiOSDevice =
      /iphone|ipad|ipod/i.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

    if (isiOSDevice) {
      setIsIos(true);
      setIsVisible(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsIos(false);
      setIsVisible(true);
    };

    const handleAppInstalled = () => {
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore
    }
  };

  const handleInstallClick = async () => {
    if (isIos) {
      setIosGuideOpen(true);
      return;
    }

    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsVisible(false);
      }
    } finally {
      setInstalling(false);
      setDeferredPrompt(null);
    }
  };

  return (
    <>
      {isVisible && (
        <div
          role="dialog"
          aria-label="Installer l'application CashPlay Music"
          className="fixed bottom-24 sm:bottom-6 left-3 right-3 sm:left-auto sm:right-5 sm:w-96 z-[60] rounded-2xl border border-[#008A3B]/50 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-md"
        >
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fermer la notification d'installation"
            className="absolute right-3 top-3 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-start gap-3 pr-6">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[#008A3B]/20 border border-[#008A3B]/40 text-[#00D05B]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-white leading-tight">
                Installer CashPlay Music
              </p>
              <p className="mt-1 text-xs text-gray-300 leading-snug">
                {isIos
                  ? "Ajoutez l'application sur votre écran d'accueil iPhone / iPad pour un accès rapide."
                  : 'Installez la PWA sur votre téléphone pour écouter et acheter en un clic.'}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  disabled={installing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#008A3B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isIos
                    ? 'Voir comment installer'
                    : installing
                      ? 'Installation...'
                      : "Installer l'app"}
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-gray-400 hover:text-white transition"
                >
                  Plus tard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <IosInstallGuideModal isOpen={iosGuideOpen} onClose={() => setIosGuideOpen(false)} />
    </>
  );
};
