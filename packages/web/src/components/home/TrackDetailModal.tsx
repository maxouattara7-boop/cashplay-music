'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  X,
  Play,
  Pause,
  ShoppingBag,
  Crown,
  ShieldCheck,
  Heart,
  Share2,
  MessageSquare,
  Lock,
  Send,
  Video,
  Music2,
  Sparkles,
  Volume2,
  Zap,
  CheckCircle,
  Trash2,
  Reply,
  X as CloseIcon,
} from 'lucide-react';
import { CatalogTrackItem } from './TrackCard';
import { useAudio } from '../../context/AudioContext';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';

export interface CommentItem {
  id: string;
  authorId?: string;
  artistId?: string | null;
  authorName: string;
  avatarText: string;
  avatarUrl?: string | null;
  accountTitle?: string;
  date: string;
  content: string;
  role?: string;
  boostScore?: number;
  isVerifiedArtist?: boolean;
  likesCount?: number;
  isLikedByMe?: boolean;
  parent?: { id: string; content: string; authorName: string } | null;
}

interface TrackDetailModalProps {
  track: CatalogTrackItem | null;
  isOpen: boolean;
  onClose: () => void;
  onBuy: (track: CatalogTrackItem, isVip?: boolean) => void;
  isPurchased?: boolean;
}

const fallbackComments: CommentItem[] = [
  {
    id: 'cd1',
    authorName: 'Mamadou K.',
    avatarText: 'MK',
    date: 'Hier',
    content: 'Morceau exceptionnel ! Fier de soutenir directement la culture africaine sur CashPlay.',
    role: 'AUDITOR',
    boostScore: 305,
  },
  {
    id: 'cd2',
    authorName: 'Fatimata D.',
    avatarText: 'FD',
    date: 'Il y a 1 jour',
    content: 'Les paroles sont profondes, merci pour cette œuvre magistrale.',
    role: 'AUDITOR',
    boostScore: 105,
  },
];

export const TrackDetailModal: React.FC<TrackDetailModalProps> = ({
  track,
  isOpen,
  onClose,
  onBuy,
  isPurchased = false,
}) => {
  const { playTrack, currentTrack, isPlaying } = useAudio();
  const { user } = useAuth();

  const [activeMediaTab, setActiveMediaTab] = useState<'cover' | 'teaser'>('cover');
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<CommentItem[]>(fallbackComments);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [replyToComment, setReplyToComment] = useState<CommentItem | null>(null);

  useEffect(() => {
    if (!isOpen || !track?.id) return;
    apiFetch<{ comments: any[] }>(`/api/v1/tracks/${track.id}/comments`, {
      token: user?.token || null,
    })
      .then((res) => {
        if (res.comments && res.comments.length > 0) {
          setComments(
            res.comments.map((c) => ({
              id: c.id,
              authorId: c.author?.id,
              artistId: c.author?.artistId || null,
              authorName: c.author?.name || 'Mélomane',
              avatarText: (c.author?.name || 'C').slice(0, 2).toUpperCase(),
              avatarUrl: c.author?.avatarUrl || null,
              accountTitle: c.author?.accountTitle,
              date: new Date(c.createdAt).toLocaleDateString('fr-FR'),
              content: c.content,
              role: c.author?.role,
              boostScore: c.author?.boostScore ?? 0,
              isVerifiedArtist: Boolean(c.author?.isVerifiedArtist),
              likesCount: c.likesCount ?? 0,
              isLikedByMe: Boolean(c.isLikedByMe),
              parent: c.parent || null,
            }))
          );
        } else {
          setComments(fallbackComments);
        }
      })
      .catch(() => {
        setComments(fallbackComments);
      });
  }, [isOpen, track?.id, user?.token]);

  if (!isOpen || !track) return null;

  const isCurrentAudioPlaying = isPlaying && currentTrack?.id === track.id;
  const salesCount = track.saleCount ?? track.streamCount ?? 0;

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    if (user?.token) {
      try {
        const res = await apiFetch<{ comment: any }>(`/api/v1/tracks/${track.id}/comments`, {
          method: 'POST',
          token: user.token,
          body: JSON.stringify({
            content: commentText.trim(),
            parentId: replyToComment?.id || undefined,
          }),
        });
        const c = res.comment;
        setComments((prev) => [
          {
            id: c.id,
            authorId: c.author?.id,
            artistId: c.author?.artistId || null,
            authorName: c.author?.name || user.fullName,
            avatarText: (c.author?.name || user.fullName || 'C').slice(0, 2).toUpperCase(),
            avatarUrl: c.author?.avatarUrl || null,
            accountTitle: c.author?.accountTitle,
            date: "À l'instant",
            content: c.content,
            role: c.author?.role || user.role,
            boostScore: c.author?.boostScore ?? 0,
            isVerifiedArtist: Boolean(c.author?.isVerifiedArtist),
            likesCount: 0,
            isLikedByMe: false,
            parent: c.parent || null,
          },
          ...prev,
        ]);
        setCommentText('');
        setReplyToComment(null);
        return;
      } catch {
        // Fallback local en mode test/démo
      }
    }

    const newComment: CommentItem = {
      id: `comm-${Date.now()}`,
      authorName: user?.fullName || 'Mélomane CashPlay',
      avatarText: user?.fullName ? user.fullName.substring(0, 2).toUpperCase() : 'CP',
      date: "À l'instant",
      content: commentText.trim(),
      role: user?.role || 'AUDITOR',
      boostScore: 0,
    };

    setComments([newComment, ...comments]);
    setCommentText('');
  };

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const albumTracks = track.releaseTracks && track.releaseTracks.length > 1 ? track.releaseTracks : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl my-auto">
        {/* Bouton de Fermeture bien dégagé */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-20 rounded-full bg-black/70 p-2 text-gray-300 backdrop-blur-md hover:bg-white/20 hover:text-white transition"
          aria-label="Fermer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto">
          {/* Colonne Gauche : Affiche HD & Teaser Vidéo */}
          <div className="md:col-span-5 bg-zinc-900/60 p-5 sm:p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/10">
            <div>
              <div className="flex items-center gap-2 mb-4 bg-black/40 p-1 rounded-xl border border-white/5">
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('cover')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeMediaTab === 'cover'
                      ? 'bg-[#008A3B] text-white shadow'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Music2 className="h-3.5 w-3.5" />
                  <span>Pochette HD</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('teaser')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeMediaTab === 'teaser'
                      ? 'bg-[#008A3B] text-white shadow'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5 text-yellow-400" />
                  <span>Teaser Vidéo</span>
                </button>
              </div>

              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black border border-white/10 shadow-2xl group">
                {activeMediaTab === 'cover' ? (
                  <>
                    <Image
                      src={track.coverUrl}
                      alt={track.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                      <Sparkles className="h-3 w-3 text-[#F59E0B]" />
                      <span className="text-[10px] font-bold text-gray-200">CashPlay Master</span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        playTrack({
                          id: track.id,
                          title: track.title,
                          artistName: track.artistName,
                          coverUrl: track.coverUrl,
                          audioUrl: track.previewUrl,
                          durationSeconds: isPurchased ? 210 : 30,
                          priceXOF: track.priceXOF,
                          isPreview: !isPurchased,
                        })
                      }
                      className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2 rounded-xl bg-[#008A3B]/90 hover:bg-[#008A3B] py-2.5 text-xs font-bold text-white backdrop-blur-sm transition shadow-lg shadow-black/60"
                    >
                      {isCurrentAudioPlaying ? (
                        <>
                          <Pause className="h-4 w-4 fill-current" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>
                            {isPurchased ? 'Écouter en intégralité' : "Écouter l'Extrait (30s max)"}
                          </span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <div className="relative h-full w-full bg-zinc-950 flex flex-col items-center justify-center p-4 text-center">
                    <div className="relative h-20 w-20 rounded-full border-2 border-[#008A3B] bg-zinc-900 flex items-center justify-center mb-3 shadow-lg shadow-[#008A3B]/30 animate-pulse">
                      <Video className="h-8 w-8 text-[#008A3B]" />
                    </div>
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Teaser Officiel
                    </span>
                    <p className="text-[11px] text-gray-400 mt-1 max-w-[200px]">
                      Aperçu préparé par {track.artistName}
                    </p>
                    <div className="mt-4 flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] text-[#008A3B] border border-[#008A3B]/30">
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Audio HD Stéréo</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Mini-playlist EP/Album sous la pochette */}
              {albumTracks.length > 0 && (
                <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="text-[11px] font-bold text-gray-300 mb-2">
                    {isPurchased ? 'Playlist complète de l’album' : 'Mini-playlist (extraits 30s max)'}
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {albumTracks.map((sub: any, idx: number) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() =>
                          playTrack({
                            id: sub.id,
                            title: sub.title,
                            artistName: track.artistName,
                            coverUrl: track.coverUrl,
                            audioUrl: sub.audioPreviewUrl || track.previewUrl,
                            durationSeconds: isPurchased ? sub.durationSeconds || 200 : 30,
                            priceXOF: sub.priceXOF || track.priceXOF,
                            isPreview: !isPurchased,
                          })
                        }
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-white/10 transition"
                      >
                        <span className="truncate text-gray-200">
                          {idx + 1}. {sub.title} {sub.isExplicit ? '[E]' : ''}
                        </span>
                        <Play className="h-3.5 w-3.5 text-[#008A3B] flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center gap-1.5 text-[#008A3B] font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>{salesCount} Ventes</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHasLiked(!hasLiked)}
                  className={`p-2 rounded-lg bg-white/5 transition ${
                    hasLiked ? 'text-red-500 bg-red-500/10' : 'text-gray-300 hover:text-white'
                  }`}
                  title="Aimer"
                >
                  <Heart className={`h-4 w-4 ${hasLiked ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={handleShare}
                  className="p-2 rounded-lg bg-white/5 text-gray-300 hover:text-white transition relative"
                  title="Partager"
                >
                  <Share2 className="h-4 w-4" />
                  {copiedLink && (
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#008A3B] text-[9px] text-white px-2 py-0.5 rounded shadow">
                      Copié!
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Colonne Droite : Infos, Achat Vrai Fan / Fan VIP & Commentaires */}
          <div className="md:col-span-7 p-5 sm:p-6 pr-12 sm:pr-14 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#008A3B]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#008A3B] border border-[#008A3B]/30 uppercase">
                      {track.genre}
                    </span>
                    <span className="text-[11px] text-gray-400">CashPlay Music</span>
                  </div>
                  <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-black text-white mt-1.5 leading-snug">
                    <span>{track.title}</span>
                    {track.isExplicit && (
                      <span className="rounded bg-zinc-700 px-1.5 py-0.5 text-[10px] font-black text-white">
                        E
                      </span>
                    )}
                  </h2>
                  <p className="text-sm font-semibold text-gray-300 mt-0.5">
                    Par{' '}
                    {track.artistId ? (
                      <Link
                        href={`/artists/${track.artistId}`}
                        onClick={onClose}
                        className="text-white hover:underline"
                      >
                        {track.artistName}
                      </Link>
                    ) : (
                      <span className="text-white">{track.artistName}</span>
                    )}
                    {track.featuringNames ? ` feat. ${track.featuringNames}` : ''}
                  </p>
                </div>

                {/* Montant bien visible et distinct de la croix de fermeture */}
                <div className="rounded-xl border border-[#008A3B]/35 bg-[#008A3B]/10 px-3.5 py-2 text-right flex-shrink-0">
                  <div className="text-xl font-black text-[#00D05B] whitespace-nowrap">
                    {track.priceXOF.toLocaleString('fr-FR')} F
                  </div>
                  <span className="text-[10px] text-gray-300 font-semibold block">FCFA</span>
                </div>
              </div>

              {/* Boutons d'Achat : Achat Vrai Fan & Achat Fan VIP */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onBuy(track, false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 px-4 text-xs font-black text-white shadow-lg shadow-[#008A3B]/25 hover:bg-[#006B2E] transition active:scale-[0.98]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Achat Vrai Fan ({track.priceXOF} F)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onBuy(track, true)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 py-3 px-4 text-xs font-black text-white shadow-lg shadow-yellow-500/20 hover:from-amber-600 hover:to-yellow-700 transition active:scale-[0.98]"
                >
                  <Crown className="h-4 w-4 text-yellow-200" />
                  <span>Achat Fan VIP</span>
                </button>
              </div>

              {/* Section Commentaires */}
              <div className="mt-6 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#008A3B]" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Commentaires ({comments.length})
                    </h3>
                  </div>
                </div>

                {isPurchased || user?.role === 'ARTIST' ? (
                  <form onSubmit={handlePostComment} className="mb-4 space-y-2">
                    {replyToComment && (
                      <div className="flex items-center justify-between rounded-lg border border-[#008A3B]/40 bg-[#008A3B]/10 px-2.5 py-1.5 text-[11px]">
                        <span className="truncate text-gray-200">
                          <strong className="text-[#00D05B]">
                            Réponse à {replyToComment.authorName} :
                          </strong>{' '}
                          {replyToComment.content}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyToComment(null)}
                          className="ml-2 text-gray-400 hover:text-white"
                        >
                          <CloseIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="relative">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder={
                          user?.role === 'ARTIST'
                            ? 'Répondre à vos fans...'
                            : 'Laissez votre commentaire (+5 Boosts)...'
                        }
                        className="w-full rounded-xl bg-white/10 py-2.5 pl-3.5 pr-11 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                      />
                      <button
                        type="submit"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-[#008A3B] text-white hover:bg-[#006B2E] transition"
                        title="Publier"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mb-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 flex items-start gap-2.5">
                    <Lock className="h-4 w-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div className="text-[11px] text-gray-300 leading-relaxed">
                      <span className="font-bold text-yellow-400">Espace Réservé aux Fans :</span>{' '}
                      Achetez ce titre pour pouvoir échanger avec l&apos;artiste et gagner +5 Boosts par commentaire.
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                  {comments.map((comm) => (
                    <div
                      key={comm.id}
                      className="rounded-xl bg-white/5 p-2.5 border border-white/5 hover:border-white/10 transition"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#008A3B] text-[9px] font-bold text-white border border-white/15">
                            {comm.avatarUrl ? (
                              <img
                                src={comm.avatarUrl}
                                alt={comm.authorName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              comm.avatarText
                            )}
                          </div>
                          {comm.artistId ? (
                            <Link
                              href={`/artists/${comm.artistId}`}
                              onClick={onClose}
                              className="font-semibold text-white hover:text-[#00D05B] hover:underline"
                            >
                              {comm.authorName}
                            </Link>
                          ) : (
                            <span className="font-semibold text-white">{comm.authorName}</span>
                          )}
                          <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.2 text-[9px] font-bold text-gray-200 border border-white/10">
                            {comm.isVerifiedArtist && <CheckCircle className="h-2.5 w-2.5 text-[#00D05B]" />}
                            {comm.accountTitle ||
                              (comm.role === 'LABEL'
                                ? 'Label'
                                : comm.role === 'ARTIST'
                                ? comm.isVerifiedArtist
                                  ? 'Artiste vérifié'
                                  : 'Artiste non vérifié'
                                : 'Mélomane')}
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded bg-yellow-500/10 px-1.5 py-0.2 text-[9px] font-bold text-yellow-300 border border-yellow-500/20">
                            <Zap className="h-2.5 w-2.5" />
                            {comm.boostScore ?? 0} Boosts
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-500">{comm.date}</span>
                          {user?.id && comm.authorId === user.id && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await apiFetch(`/api/v1/tracks/comments/${comm.id}`, {
                                    method: 'DELETE',
                                    token: user.token,
                                  });
                                  setComments((prev) => prev.filter((item) => item.id !== comm.id));
                                } catch {
                                  // ignore
                                }
                              }}
                              className="text-red-400 hover:text-red-300"
                              title="Supprimer mon commentaire"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      {comm.parent && (
                        <div className="mt-1.5 ml-7 rounded-lg border-l-2 border-[#008A3B] bg-black/30 px-2 py-1 text-[10px] text-gray-400">
                          <span className="font-bold text-[#00D05B]">{comm.parent.authorName} :</span>{' '}
                          <span className="line-clamp-1">{comm.parent.content}</span>
                        </div>
                      )}
                      <p className="mt-1 text-xs text-gray-300 pl-7 leading-relaxed">{comm.content}</p>
                      {(isPurchased || user?.role === 'ARTIST') && (
                        <div className="mt-1.5 pl-7 flex items-center gap-3 text-[10px]">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user?.token) return;
                              try {
                                const res = await apiFetch<{ liked: boolean; likesCount: number }>(
                                  `/api/v1/tracks/comments/${comm.id}/like`,
                                  { method: 'POST', token: user.token }
                                );
                                setComments((prev) =>
                                  prev.map((item) =>
                                    item.id === comm.id
                                      ? { ...item, isLikedByMe: res.liked, likesCount: res.likesCount }
                                      : item
                                  )
                                );
                              } catch {
                                // ignore
                              }
                            }}
                            className={`inline-flex items-center gap-1 font-semibold transition ${
                              comm.isLikedByMe ? 'text-red-400' : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            <Heart className={`h-3 w-3 ${comm.isLikedByMe ? 'fill-red-400' : ''}`} />
                            <span>{comm.likesCount ?? 0}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyToComment(comm)}
                            className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition"
                          >
                            <Reply className="h-3 w-3" />
                            <span>Répondre</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-500">
              <span>Paiement mobile instantané Orange Money, Moov, Wave, Carte</span>
              <span>Propulsé par SasPay UEMOA</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
