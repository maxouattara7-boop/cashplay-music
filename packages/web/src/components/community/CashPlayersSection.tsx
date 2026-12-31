'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { useLanguage } from '../../context/LanguageContext';
import {
  MessageCircle,
  Send,
  Zap,
  Image as ImageIcon,
  ShieldAlert,
  CheckCircle,
  Heart,
  Reply,
  X,
  Lock,
  Trash2,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';

interface CashPlayersSectionProps {
  user: any;
  onRequireAuth: () => void;
  compact?: boolean;
}

export const CashPlayersSection: React.FC<CashPlayersSectionProps> = ({
  user,
  onRequireAuth,
  compact = false,
}) => {
  const { lang, t } = useLanguage();
  const [posts, setPosts] = useState<any[]>([]);
  const [eligibility, setEligibility] = useState<{ eligible: boolean; reason?: string }>({
    eligible: true,
  });
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [replyTo, setReplyTo] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(compact ? 5 : 60);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ posts: any[]; eligibility?: { eligible: boolean; reason?: string } }>(
        '/api/v1/community/posts',
        { token: user?.token || null }
      );
      setPosts(res.posts || []);
      if (res.eligibility) {
        setEligibility(res.eligibility);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token) {
      onRequireAuth();
      return;
    }
    if (!content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ post: any }>('/api/v1/community/posts', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUrl.trim() || undefined,
          parentId: replyTo?.id || undefined,
        }),
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setImageUrl('');
      setReplyTo(null);
    } catch (err: any) {
      setError(err.message || 'Publication refusée');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user?.token) {
      onRequireAuth();
      return;
    }
    try {
      const res = await apiFetch<{ postId: string; liked: boolean; likesCount: number }>(
        `/api/v1/community/posts/${postId}/like`,
        {
          method: 'POST',
          token: user.token,
        }
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isLikedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
    } catch (err: any) {
      setError(err.message || 'Action impossible');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/community/posts/${postId}`, {
        method: 'DELETE',
        token: user.token,
      });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err: any) {
      setError(err.message || 'Suppression impossible');
    }
  };

  const visiblePosts = compact ? posts.slice(0, visibleCount) : posts;

  return (
    <div className="space-y-6">
      <section className="keep-dark rounded-2xl border border-[#008A3B]/30 bg-gradient-to-r from-[#006B2E]/30 via-zinc-900 to-zinc-950 p-6">
        <div className="flex items-center gap-2.5">
          <MessageCircle className="h-6 w-6 text-[#00D05B]" />
          <h2 className="text-xl sm:text-2xl font-black text-white">
            {t('Communauté « Les CashPlayers »', '“The CashPlayers” Community')}
          </h2>
        </div>
        <p className="mt-1.5 text-xs text-gray-300 leading-relaxed">
          {t(
            'Échangez sur les nouvelles sorties, likez, citez les messages et soutenez vos artistes africains favoris.',
            'Discuss new releases, like, quote posts, and support your favorite African artists.'
          )}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/25 px-3 py-1.5 text-[11px] text-yellow-200">
            <ShieldAlert className="h-3.5 w-3.5 text-yellow-400" />
            <span>
              {t(
                'Modération active : les propos haineux et numéros de téléphone sont bloqués.',
                'Active moderation: hate speech and phone numbers are blocked.'
              )}
            </span>
          </div>
          {!eligibility.eligible && (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/15 px-3 py-1.5 text-[11px] text-gray-300">
              <Lock className="h-3.5 w-3.5 text-[#00D05B]" />
              <span>
                {eligibility.reason ||
                  t(
                    'Réservé aux membres actifs (1 achat pour mélomane, 1 son pour artiste, abonnement actif pour label).',
                    'Reserved for active members (1 purchase for listener, 1 track for artist, active plan for label).'
                  )}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Formulaire de publication */}
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5 space-y-3"
      >
        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {replyTo && (
          <div className="flex items-center justify-between rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/10 px-3 py-2 text-xs">
            <div className="truncate pr-3">
              <span className="font-bold text-[#00D05B]">
                {t('Réponse à', 'Replying to')} {replyTo.author?.name} :{' '}
              </span>
              <span className="text-gray-300">{replyTo.content}</span>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={Boolean(user && !eligibility.eligible)}
          placeholder={
            !user
              ? t('Connectez-vous pour publier dans Les CashPlayers...', 'Sign in to post in The CashPlayers...')
              : !eligibility.eligible
              ? eligibility.reason || t('Participation réservée aux membres actifs.', 'Participation reserved for active members.')
              : t('Partagez un avis, une découverte musicale ou un moment fun...', 'Share a review, music discovery, or fun moment...')
          }
          className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B] disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer hover:text-white">
            <ImageIcon className="h-4 w-4 text-[#008A3B]" />
            <span>{imageUrl ? t('Photo ajoutée ✓', 'Photo added ✓') : t('Joindre une photo', 'Attach a photo')}</span>
            <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
          </label>
          <button
            type="submit"
            disabled={submitting || Boolean(user && !eligibility.eligible)}
            className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-5 py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{submitting ? t('Envoi...', 'Sending...') : t('Publier', 'Post')}</span>
          </button>
        </div>
      </form>

      {/* Fil d'actualité */}
      <div className="space-y-4">
        {loading ? (
          <p className="text-xs text-gray-400">{t('Chargement des publications...', 'Loading posts...')}</p>
        ) : visiblePosts.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-8 text-center text-xs text-gray-400">
            {t('Soyez le premier à lancer la discussion dans Les CashPlayers !', 'Be the first to start the discussion in The CashPlayers!')}
          </div>
        ) : (
          visiblePosts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#008A3B] text-xs font-black text-white border border-white/15">
                    {post.author?.avatarUrl ? (
                      <img
                        src={post.author.avatarUrl}
                        alt={post.author?.name || 'Membre'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (post.author?.name || 'C').slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {post.author?.artistId ? (
                        <Link
                          href={`/artists/${post.author.artistId}`}
                          className="text-sm font-bold text-white hover:text-[#00D05B] underline-offset-2 hover:underline transition"
                        >
                          {post.author?.name}
                        </Link>
                      ) : (
                        <span className="text-sm font-bold text-white">{post.author?.name}</span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-gray-200 border border-white/10">
                        {post.author?.isVerifiedArtist && (
                          <CheckCircle className="h-2.5 w-2.5 text-[#00D05B]" />
                        )}
                        {post.author?.accountTitle ||
                          (post.author?.role === 'LABEL'
                            ? 'Label'
                            : post.author?.role === 'ARTIST'
                            ? post.author?.isVerifiedArtist
                              ? t('Artiste vérifié', 'Verified Artist')
                              : t('Artiste non vérifié', 'Unverified Artist')
                            : t('Mélomane', 'Listener'))}
                      </span>
                      <span className="inline-flex items-center gap-0.5 rounded bg-yellow-500/10 px-1.5 py-0.5 text-[10px] font-bold text-yellow-300 border border-yellow-500/20">
                        <Zap className="h-2.5 w-2.5" />
                        {post.author?.boostScore ?? 0} Boosts
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500">
                      {new Date(post.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR')}
                    </span>
                  </div>
                </div>
              </div>

              {post.parent && (
                <div className="rounded-xl border-l-2 border-[#008A3B] bg-black/40 px-3 py-2 text-xs text-gray-300">
                  <p className="font-bold text-[#00D05B]">
                    {post.parent.authorName} ({post.parent.accountTitle})
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-gray-400">{post.parent.content}</p>
                </div>
              )}

              <p className="text-xs sm:text-sm text-gray-200 leading-relaxed whitespace-pre-line">
                {post.content}
              </p>

              {post.imageUrl && (
                <div className="overflow-hidden rounded-xl border border-white/10 bg-black/50">
                  <img
                    src={post.imageUrl}
                    alt="Partage CashPlayers"
                    className="mx-auto max-h-[520px] w-full object-contain"
                  />
                </div>
              )}

              <div className="flex items-center gap-4 pt-2 border-t border-white/5 text-xs">
                <button
                  type="button"
                  onClick={() => handleToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                    post.isLikedByMe
                      ? 'bg-red-500/15 text-red-400 font-bold'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${post.isLikedByMe ? 'fill-red-400 text-red-400' : ''}`}
                  />
                  <span>{post.likesCount ?? 0} {t("J'aime", 'Likes')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!user?.token) {
                      onRequireAuth();
                      return;
                    }
                    setReplyTo(post);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-gray-400 hover:bg-white/5 hover:text-white transition"
                >
                  <Reply className="h-3.5 w-3.5" />
                  <span>{t('Répondre / Citer', 'Reply / Quote')}</span>
                </button>

                {user?.id && post.author?.id === user.id && (
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id)}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-red-400 hover:bg-red-500/15 transition"
                    title={t('Supprimer mon message', 'Delete my post')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('Supprimer', 'Delete')}</span>
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {compact && posts.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {visibleCount < posts.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 5)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <ChevronDown className="h-4 w-4" />
              <span>{t('Voir plus', 'Show more')}</span>
            </button>
          )}
          <Link
            href="/cashplayers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
          >
            <span>{t('Page de la communauté', 'Community page')}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
};
