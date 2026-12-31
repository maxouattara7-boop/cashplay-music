'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play, Pause, ShoppingBag, Heart, Share2, Headphones, Eye, Check } from 'lucide-react';
import { useAudio } from '../../context/AudioContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../lib/api';

export interface CatalogTrackItem {
  id: string;
  title: string;
  artistId?: string;
  artistName: string;
  isVerifiedArtist?: boolean;
  coverUrl: string;
  genre: string;
  priceXOF: number;
  previewUrl: string;
  streamCount?: number;
  saleCount?: number;
  viewCount?: number;
  likeCount?: number;
  likedByMe?: boolean;
  isExplicit?: boolean;
  featuringNames?: string | null;
  releaseId?: string;
  releaseType?: 'SINGLE' | 'EP' | 'ALBUM';
  releaseTitle?: string;
  releasePriceXOF?: number;
  releaseTracks?: any[];
}

interface TrackCardProps {
  track: CatalogTrackItem;
  onBuyClick: (track: CatalogTrackItem) => void;
  onOpenDetail?: (track: CatalogTrackItem) => void;
  onPreviewPlay?: (track: CatalogTrackItem) => void;
  onRequireAuth?: () => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  onBuyClick,
  onOpenDetail,
  onPreviewPlay,
  onRequireAuth,
}) => {
  const { playTrack, currentTrack, isPlaying } = useAudio();
  const { user } = useAuth();
  const { t } = useLanguage();
  const isThisPlaying = isPlaying && currentTrack?.id === track.id;
  const [liked, setLiked] = useState(Boolean(track.likedByMe));
  const [likeCount, setLikeCount] = useState(track.likeCount ?? 0);
  const [liking, setLiking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setLiked(Boolean(track.likedByMe));
    setLikeCount(track.likeCount ?? 0);
  }, [track.likedByMe, track.likeCount]);

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user?.token) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        alert(t('Connectez-vous pour aimer ce morceau.', 'Sign in to like this track.'));
      }
      return;
    }
    if (liking) return;
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);
    setLiking(true);
    try {
      const res = await apiFetch<{ likeCount: number; likedByMe: boolean }>(
        `/api/v1/tracks/${track.id}/like`,
        { method: 'POST', token: user.token }
      );
      setLiked(Boolean(res.likedByMe));
      setLikeCount(res.likeCount ?? 0);
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setLiking(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/?track=${encodeURIComponent(track.id)}`;
    const shareText = t(
      `Écoute et achète "${track.title}" de ${track.artistName} sur CashPlay Music`,
      `Listen and buy "${track.title}" by ${track.artistName} on CashPlay Music`
    );

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${track.title} — ${track.artistName}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback copie presse-papiers si annulé ou non supporté
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => null);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      onClick={() => onOpenDetail && onOpenDetail(track)}
      className="group relative cursor-pointer rounded-xl bg-zinc-900/80 border border-white/5 p-3.5 transition-all duration-300 hover:border-[#008A3B]/40 hover:bg-zinc-800/80 hover:shadow-lg hover:shadow-[#008A3B]/10"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-800">
        <Image
          src={track.coverUrl}
          alt={track.title}
          fill
          className="object-cover transition duration-300 group-hover:scale-105"
        />

        {/* Bouton Play Extrait Overlay */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPreviewPlay?.(track);
            playTrack({
              id: track.id,
              title: track.title,
              artistName: track.artistName,
              coverUrl: track.coverUrl,
              audioUrl: track.previewUrl,
              durationSeconds: 30,
              priceXOF: track.priceXOF,
              isPreview: true,
              genre: track.genre,
            });
          }}
          className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#008A3B] text-white shadow-lg shadow-black/50 transition-all duration-200 hover:scale-110 hover:bg-[#006B2E] ${
            isThisPlaying ? 'opacity-100 ring-2 ring-white' : 'opacity-90 sm:opacity-0 group-hover:opacity-100'
          }`}
          title={t("Écouter l'extrait 30s", 'Play 30s preview')}
        >
          {isThisPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
        </button>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-gray-400">
          <span className="font-semibold text-[#008A3B] uppercase">{track.genre}</span>
          <span>{track.priceXOF} F CFA</span>
        </div>

        <h4 className="mt-1 flex items-center gap-1.5 truncate text-sm font-bold text-white group-hover:text-[#008A3B] transition">
          <span className="truncate">{track.title}</span>
          {track.isExplicit && (
            <span
              title={t('Contenu explicite', 'Explicit content')}
              className="flex-shrink-0 rounded bg-zinc-700 px-1 py-0.2 text-[9px] font-black text-white"
            >
              E
            </span>
          )}
        </h4>
        {track.artistId ? (
          <Link
            href={`/artists/${track.artistId}`}
            onClick={(e) => e.stopPropagation()}
            className="block truncate text-xs text-gray-400 hover:text-white transition"
          >
            {track.artistName}
            {track.featuringNames ? ` feat. ${track.featuringNames}` : ''}
          </Link>
        ) : (
          <p className="truncate text-xs text-gray-400">
            {track.artistName}
            {track.featuringNames ? ` feat. ${track.featuringNames}` : ''}
          </p>
        )}

        {/* Vues, Écoutes & Achats sur chaque miniature */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-gray-400">
          <span className="inline-flex items-center gap-1" title={t('Nombre de vues', 'Views')}>
            <Eye className="h-3 w-3 text-blue-400" />
            <span>{track.viewCount ?? 0} {t('vues', 'views')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Headphones className="h-3 w-3 text-[#008A3B]" />
            <span>{track.streamCount ?? 0} {t('écoutes', 'plays')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <ShoppingBag className="h-3 w-3 text-yellow-400" />
            <span>{track.saleCount ?? 0} {t('achats', 'sales')}</span>
          </span>
        </div>

        {/* Action Achat */}
        <div className="mt-3 flex items-center justify-between pt-2 border-t border-white/5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBuyClick(track);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#008A3B] transition"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{t('Acheter', 'Buy')}</span>
          </button>

          <div className="flex items-center gap-1 text-gray-400">
            <button
              type="button"
              onClick={handleToggleLike}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs transition ${
                liked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
              }`}
              title={liked ? t('Retirer le J’aime', 'Unlike') : t('Aimer ce morceau', 'Like this track')}
            >
              <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-red-500 text-red-500' : ''}`} />
              <span className="text-[11px] font-semibold tabular-nums">{likeCount}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center gap-1 rounded-md p-1 transition ${
                copiedLink ? 'text-[#00D05B]' : 'hover:text-white'
              }`}
              title={copiedLink ? t('Lien copié !', 'Link copied!') : t("Partager le lien d'achat", 'Share purchase link')}
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
