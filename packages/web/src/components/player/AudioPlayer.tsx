'use client';

import React from 'react';
import Image from 'next/image';
import { useAudio } from '../../context/AudioContext';
import { useLanguage } from '../../context/LanguageContext';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, ShoppingBag, Sparkles } from 'lucide-react';

interface AudioPlayerProps {
  onBuyTrack?: (trackId: string) => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ onBuyTrack }) => {
  const { currentTrack, isPlaying, isPlayingAd, progress, duration, togglePlay, seek, volume, setVolume } = useAudio();
  const { t } = useLanguage();

  if (!currentTrack) return null;

  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs)) return '0:00';
    const mins = Math.floor(secs / 60);
    const remaining = Math.floor(secs % 60);
    return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/95 px-3 sm:px-4 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] backdrop-blur-xl shadow-2xl">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
        {/* Infos Titre & Vinyle animé + actions rapides mobile */}
        <div className="flex items-center justify-between gap-2.5 w-full sm:w-1/3 sm:min-w-[220px]">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Disque Vinyle Rotatif avec Logo CashPlay */}
            <div
              className={`relative h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 rounded-full border-2 border-[#F59E0B] bg-black p-1 shadow-lg shadow-[#008A3B]/20 transition-all ${
                isPlaying ? 'animate-[spin_5s_linear_infinite]' : ''
              }`}
              title="Disque CashPlay en lecture"
            >
              <div className="relative h-full w-full overflow-hidden rounded-full bg-white">
                <Image
                  src="/cashplay-logo.jpg"
                  alt="Logo CashPlay Music"
                  fill
                  className="object-contain p-0.5"
                />
              </div>
              <div className="absolute inset-0 m-auto h-2 w-2 rounded-full border border-zinc-900 bg-[#F59E0B]" />
            </div>

            {/* Pochette Album & Infos */}
            <div className="flex items-center gap-2 overflow-hidden min-w-0">
              <div className="relative hidden xs:block h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 overflow-hidden rounded-md bg-zinc-800 shadow-inner">
                {currentTrack.coverUrl ? (
                  <Image
                    src={currentTrack.coverUrl}
                    alt={currentTrack.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#006B2E] text-white font-bold text-xs">
                    CP
                  </div>
                )}
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="truncate text-xs sm:text-sm font-bold text-white">{currentTrack.title}</h4>
                  {isPlayingAd ? (
                    <span className="flex-shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 border border-amber-500/40">
                      {t('PUB 30s', 'AD 30s')}
                    </span>
                  ) : (
                    currentTrack.isPreview && (
                      <span className="flex-shrink-0 rounded bg-yellow-500/20 px-1 py-0.5 text-[9px] font-semibold text-yellow-400 border border-yellow-500/30">
                        30s
                      </span>
                    )
                  )}
                </div>
                <p className="truncate text-[11px] sm:text-xs text-gray-400">{currentTrack.artistName}</p>
              </div>
            </div>
          </div>

          {/* Bouton Play + Achat sur mobile */}
          <div className="flex sm:hidden items-center gap-2 flex-shrink-0">
            <button
              onClick={togglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#008A3B] text-white shadow-lg shadow-[#008A3B]/40"
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
            </button>
            {currentTrack.isPreview && !currentTrack.isPurchased && (
              <button
                onClick={() => onBuyTrack && onBuyTrack(currentTrack.id)}
                className="flex items-center gap-1 rounded-full bg-[#008A3B] px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                <ShoppingBag className="h-3 w-3" />
                <span>{currentTrack.priceXOF} F</span>
              </button>
            )}
          </div>
        </div>

        {/* Contrôles de Lecture & Barre de Progression */}
        <div className="flex flex-1 flex-col items-center w-full sm:max-w-2xl">
          <div className="hidden sm:flex items-center gap-5 mb-1.5">
            <button className="text-gray-400 hover:text-white transition">
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={togglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#008A3B] text-white shadow-lg shadow-[#008A3B]/40 hover:bg-[#006B2E] hover:scale-105 transition"
            >
              {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
            </button>
            <button className="text-gray-400 hover:text-white transition">
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex w-full items-center gap-2 sm:gap-3">
            <span className="text-[10px] sm:text-[11px] font-medium text-gray-400 w-8 text-right">
              {formatTime(progress)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={progress}
              disabled={isPlayingAd}
              onChange={(e) => seek(Number(e.target.value))}
              className={`h-1.5 flex-1 appearance-none rounded-lg bg-zinc-700 accent-[#008A3B] ${
                isPlayingAd ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
              }`}
            />
            <span className="text-[10px] sm:text-[11px] font-medium text-gray-400 w-8">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Bouton Achat / Volume Desktop */}
        <div className="hidden sm:flex items-center justify-end gap-4 w-1/4 min-w-[180px]">
          {currentTrack.isPreview && !currentTrack.isPurchased && (
              <button
                onClick={() => onBuyTrack && onBuyTrack(currentTrack.id)}
                className="flex items-center gap-1.5 rounded-full bg-[#008A3B] px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-[#006B2E] transition"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>{t('Acheter', 'Buy')} ({currentTrack.priceXOF} F)</span>
              </button>
          )}

          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => setVolume(volume === 0 ? 0.8 : 0)}
              className="text-gray-400 hover:text-white"
            >
              {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 h-1 cursor-pointer appearance-none rounded-lg bg-zinc-700 accent-[#008A3B]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
