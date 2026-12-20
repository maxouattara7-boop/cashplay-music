'use client';

import React from 'react';
import { Smartphone, Share, PlusSquare, CheckCircle2, X } from 'lucide-react';

interface IosInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IosInstallGuideModal: React.FC<IosInstallGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl border border-[#008A3B]/40 bg-zinc-950 p-6 shadow-2xl space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white"
          aria-label="Fermer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008A3B]/20 text-[#00D05B]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">Installer sur iPhone / iPad</h3>
            <p className="text-xs text-gray-400">
              Ajoutez CashPlay Music comme une véritable application iOS
            </p>
          </div>
        </div>

        <ol className="space-y-3 text-xs text-gray-200">
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              1
            </span>
            <span>
              Ouvrez <strong>cashplay-music.onrender.com</strong> dans le navigateur <strong>Safari</strong> sur votre iPhone ou iPad.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              2
            </span>
            <span className="flex-1">
              Appuyez sur le bouton <strong>Partager</strong> <Share className="inline h-3.5 w-3.5 text-blue-400 mx-0.5" /> en bas (ou en haut sur iPad) de votre écran Safari.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              3
            </span>
            <span className="flex-1">
              Faites défiler vers le bas et sélectionnez <PlusSquare className="inline h-3.5 w-3.5 text-[#00D05B] mx-0.5" /> <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-white/5 p-3 border border-white/10">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-[11px] font-black text-white">
              4
            </span>
            <span className="flex-1">
              Appuyez sur <strong>« Ajouter »</strong> <CheckCircle2 className="inline h-3.5 w-3.5 text-[#00D05B] mx-0.5" /> en haut à droite. L&apos;icône <strong>CashPlay Music</strong> apparaîtra sur votre écran d&apos;accueil !
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
        >
          J&apos;ai compris
        </button>
      </div>
    </div>
  );
};
