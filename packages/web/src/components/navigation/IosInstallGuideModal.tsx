'use client';

import React from 'react';
import { Smartphone, Share, PlusSquare, CheckCircle2, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface IosInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IosInstallGuideModal: React.FC<IosInstallGuideModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl border border-[#008A3B]/40 bg-zinc-950 p-6 shadow-2xl space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white"
          aria-label={t('Fermer', 'Close')}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008A3B]/20 text-[#00D05B]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">{t('Installer sur iPhone / iPad', 'Install on iPhone / iPad')}</h3>
            <p className="text-xs text-gray-400">
              {t('Ajoutez CashPlay Music comme une véritable application iOS', 'Add CashPlay Music as a native iOS app')}
            </p>
          </div>
        </div>

        <ol className="space-y-3 text-xs text-gray-200">
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              1
            </span>
            <span>
              {t('Ouvrez ', 'Open ')}
              <strong>cashplaymusic.com</strong>
              {t(' dans le navigateur ', ' in the ')}
              <strong>Safari</strong>
              {t(' sur votre iPhone ou iPad.', ' browser on your iPhone or iPad.')}
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              2
            </span>
            <span className="flex-1">
              {t('Appuyez sur le bouton ', 'Tap the ')}
              <strong>{t('Partager', 'Share')}</strong> <Share className="inline h-3.5 w-3.5 text-blue-400 mx-0.5" />{' '}
              {t('en bas (ou en haut sur iPad) de votre écran Safari.', 'button at the bottom (or top on iPad) of your Safari screen.')}
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              3
            </span>
            <span className="flex-1">
              {t('Faites défiler vers le bas et sélectionnez ', 'Scroll down and select ')}
              <PlusSquare className="inline h-3.5 w-3.5 text-[#00D05B] mx-0.5" />{' '}
              <strong>{t('« Sur l’écran d’accueil »', '“Add to Home Screen”')}</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              4
            </span>
            <span className="flex-1">
              {t('Appuyez sur ', 'Tap ')}
              <strong>{t('« Ajouter »', '“Add”')}</strong> <CheckCircle2 className="inline h-3.5 w-3.5 text-[#00D05B] mx-0.5" />{' '}
              {t("en haut à droite. L'icône ", 'at the top right. The ')}
              <strong>CashPlay Music</strong>
              {t(" apparaîtra sur votre écran d'accueil !", ' icon will appear on your home screen!')}
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
        >
          {t("J'ai compris", 'Got it')}
        </button>
      </div>
    </div>
  );
};
