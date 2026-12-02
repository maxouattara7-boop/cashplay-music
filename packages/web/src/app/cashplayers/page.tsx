'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { ArrowLeft, MessageCircle, Send, Zap, ShieldAlert, Image as ImageIcon, CheckCircle } from 'lucide-react';

export default function CashPlayersCommunityPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ posts: any[] }>('/api/v1/community/posts', { token: null });
      setPosts(res.posts || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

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
      setAuthModalOpen(true);
      return;
    }
    if (!content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ post: any }>('/api/v1/community/posts', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({ content: content.trim(), imageUrl: imageUrl.trim() || undefined }),
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setImageUrl('');
    } catch (err: any) {
      setError(err.message || 'Publication refusée');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au catalogue</span>
        </Link>

        <section className="rounded-2xl border border-[#008A3B]/30 bg-gradient-to-r from-[#006B2E]/30 via-zinc-900 to-zinc-950 p-6 mb-6">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-6 w-6 text-[#00D05B]" />
            <h1 className="text-2xl font-black text-white">Communauté « Les CashPlayers »</h1>
          </div>
          <p className="mt-1.5 text-xs text-gray-300 leading-relaxed">
            Échangez sur les nouvelles sorties, partagez vos moments musicaux et soutenez vos artistes africains favoris.
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/25 px-3 py-1.5 text-[11px] text-yellow-200">
            <ShieldAlert className="h-3.5 w-3.5 text-yellow-400" />
            <span>Modération active : les propos haineux et numéros de téléphone sont bloqués.</span>
          </div>
        </section>

        {/* Formulaire de publication */}
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5 mb-8 space-y-3"
        >
          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-300">
              {error}
            </div>
          )}
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              user
                ? 'Partagez un avis, une découverte musicale ou un moment fun...'
                : 'Connectez-vous pour publier dans Les CashPlayers...'
            }
            className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer hover:text-white">
              <ImageIcon className="h-4 w-4 text-[#008A3B]" />
              <span>{imageUrl ? 'Photo ajoutée ✓' : 'Joindre une photo'}</span>
              <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-5 py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Envoi...' : 'Publier'}</span>
            </button>
          </div>
        </form>

        {/* Fil d'actualité */}
        <div className="space-y-4">
          {loading ? (
            <p className="text-xs text-gray-400">Chargement des publications...</p>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-8 text-center text-xs text-gray-400">
              Soyez le premier à lancer la discussion dans Les CashPlayers !
            </div>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#008A3B] text-xs font-black text-white">
                      {(post.author?.name || 'C').slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{post.author?.name}</span>
                        {post.author?.role === 'ARTIST' ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/30">
                            <CheckCircle className="h-2.5 w-2.5" />
                            {post.author?.isVerifiedArtist ? 'Artiste vérifié' : 'Artiste'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 rounded bg-yellow-500/10 px-1.5 py-0.5 text-[10px] font-bold text-yellow-300 border border-yellow-500/20">
                            <Zap className="h-2.5 w-2.5" />
                            {post.author?.boostScore ?? 0} Boosts
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500">
                        {new Date(post.createdAt).toLocaleString('fr-FR')}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-gray-200 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>

                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt="Partage CashPlayers"
                    className="max-h-80 w-full rounded-xl object-cover border border-white/10"
                  />
                )}
              </article>
            ))
          )}
        </div>
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
