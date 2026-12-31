'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ListMusic, Play, Pause, Lock, CheckCircle2, X, ShoppingBag } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { PurchaseTarget } from '../payments/PurchaseModal';

export interface PublicPlaylistTrack {
  id: string;
  title: string;
  artistId?: string | null;
  artistName: string;
  coverUrl: string;
  audioPreviewUrl: string;
  audioUrl: string;
  durationSeconds: number;
}

export interface PublicPlaylist {
  id: string;
  title: string;
  genre?: string | null;
  coverUrl: string;
  priceXOF: number;
  isAuto: boolean;
  isSpecial: boolean;
  isFeatured: boolean;
  hasActiveAccess: boolean;
  expiresAt?: string | null;
  tracks: PublicPlaylistTrack[];
}

interface PlaylistsDiscoverySectionProps {
  onBuyPlaylist: (target: PurchaseTarget) => void;
  onRequireAuth: () => void;
  refreshSignal?: number;
}

export const PlaylistsDiscoverySection: React.FC<PlaylistsDiscoverySectionProps> = ({
  onBuyPlaylist,
  onRequireAuth,
  refreshSignal = 0,
}) => {
  const { user } = useAuth();
  const { playTrack, currentTrack, isPlaying } = useAudio();
  const { formatAmount } = useCurrency();
  const { lang, t } = useLanguage();

  const [playlists, setPlaylists] = useState<PublicPlaylist[]>([]);
  const [selected, setSelected] = useState<PublicPlaylist | null>(null);

  const loadPlaylists = useCallback(async () => {
    try {
      const res = await apiFetch<{ playlists: PublicPlaylist[] }>('/api/v1/playlists', {
        token: user?.token || null,
      });
      const list = res.playlists || [];
      setPlaylists(list);
      setSelected((prev) => (prev ? list.find((p) => p.id === prev.id) || prev : null));
    } catch {
      setPlaylists([]);
    }
  }, [user?.token]);

  useEffect(() => {
    void loadPlaylists();
  }, [loadPlaylists, refreshSignal]);

  if (playlists.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <ListMusic className="h-5 w-5 text-[#00D05B]" />
            <span>{t('Playlists et découverte', 'Playlists & Discovery')}</span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {t(
              "Écoute illimitée pendant 7 jours dans n'importe quel ordre",
              'Unlimited listening for 7 days in any order'
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {playlists.map((pl) => (
          <button
            key={pl.id}
            type="button"
            onClick={() => setSelected(pl)}
            className="group text-left rounded-2xl border border-white/10 bg-zinc-900/70 p-3 hover:border-[#008A3B]/50 hover:bg-zinc-900 transition shadow-lg"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-800">
              <img
                src={pl.coverUrl || '/cashplay-logo.jpg'}
                alt={pl.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute top-2 left-2 flex gap-1">
                {pl.isFeatured && (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-black">
                    {t('À la une', 'Featured')}
                  </span>
                )}
                {pl.hasActiveAccess && (
                  <span className="rounded-full bg-[#008A3B] px-2 py-0.5 text-[10px] font-bold text-white">
                    {t('Actif 7j', 'Active 7d')}
                  </span>
                )}
              </div>
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] font-bold text-white">
                <span>{pl.tracks.length} {t('titre(s)', 'track(s)')}</span>
                <span className="rounded-full bg-black/70 px-2 py-0.5 text-[#00D05B]">
                  {formatAmount(pl.priceXOF)}
                </span>
              </div>
            </div>
            <h3 className="mt-2.5 truncate text-sm font-black text-white">{pl.title}</h3>
            <p className="truncate text-[11px] text-gray-400">
              {pl.isSpecial ? t('Playlist spéciale CashPlay', 'CashPlay Special Playlist') : pl.genre || t('Découverte', 'Discovery')}
            </p>
          </button>
        ))}
      </div>

      {/* Modale Aperçu & Écoute / Achat Playlist */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[88vh] flex flex-col">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white"
              aria-label={t('Fermer', 'Close')}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-4 pb-4 border-b border-white/10">
              <img
                src={selected.coverUrl || '/cashplay-logo.jpg'}
                alt={selected.title}
                className="h-20 w-20 rounded-xl object-cover border border-white/10 flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-black text-white truncate">{selected.title}</h3>
                <p className="text-xs text-gray-400">
                  {selected.tracks.length} {t('chanson(s) • Accès illimité 7 jours', 'song(s) • 7-day unlimited access')}
                </p>
                {selected.hasActiveAccess && selected.expiresAt ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#00D05B]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {t('Débloquée jusqu’au', 'Unlocked until')}{' '}
                      {new Date(selected.expiresAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'fr-FR')}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-black text-[#00D05B]">
                    {formatAmount(selected.priceXOF)} / {t('semaine', 'week')}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
              {selected.tracks.map((tr, idx) => {
                const isCurr = isPlaying && currentTrack?.id === tr.id;
                return (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-gray-500 w-5">{idx + 1}.</span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{tr.title}</div>
                        <div className="truncate text-[11px] text-gray-400">{tr.artistName}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        playTrack({
                          id: tr.id,
                          title: tr.title,
                          artistName: tr.artistName,
                          coverUrl: tr.coverUrl,
                          audioUrl: selected.hasActiveAccess ? tr.audioUrl : tr.audioPreviewUrl,
                          durationSeconds: selected.hasActiveAccess ? tr.durationSeconds : 30,
                          priceXOF: 0,
                          isPreview: !selected.hasActiveAccess,
                        })
                      }
                      className="flex items-center gap-1 rounded-lg bg-[#008A3B]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#00D05B] hover:bg-[#008A3B] hover:text-white transition"
                    >
                      {isCurr ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      <span>{selected.hasActiveAccess ? t('Écouter', 'Listen') : t('Extrait', 'Preview')}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {!selected.hasActiveAccess && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    if (!user?.token) {
                      onRequireAuth();
                      return;
                    }
                    onBuyPlaylist({
                      id: selected.id,
                      title: `${t('Playlist 7j', '7d Playlist')} : ${selected.title}`,
                      artistName: `${selected.tracks.length} ${t('titres', 'tracks')}`,
                      coverUrl: selected.coverUrl,
                      priceXOF: selected.priceXOF,
                      targetType: 'PLAYLIST',
                    });
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                >
                  {user?.token ? <ShoppingBag className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span>{t('Acheter la playlist (7 jours)', 'Buy playlist (7 days)')} — {formatAmount(selected.priceXOF)}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
