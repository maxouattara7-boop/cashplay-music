'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar } from '../../components/navigation/Navbar';
import { AudioPlayer } from '../../components/player/AudioPlayer';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../lib/api';
import { ArrowLeft, Play, Pause, Gift, Copy, Check, Music, Download, Loader2, Lock } from 'lucide-react';

interface PurchasedItem {
  id: string;
  trackId: string;
  title: string;
  artistName: string;
  coverUrl: string;
  audioUrl: string;
  durationSeconds: number;
  priceXOF: number;
  purchaseDate: string;
}

export default function MyLibraryPage() {
  const { user } = useAuth();
  const { playTrack, currentTrack, isPlaying } = useAudio();
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [purchases, setPurchases] = useState<PurchasedItem[]>([]);
  const [affiliationStats, setAffiliationStats] = useState<{
    qualifiedCount: number;
    targetThreshold: number;
    freeDownloadsEarned: number;
    referralCode: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    if (!user?.token) {
      setPurchases([]);
      setAffiliationStats(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [libRes, affRes] = await Promise.all([
        apiFetch<{ purchases: any[] }>('/api/v1/tracks/library/me', { token: user.token }),
        apiFetch<{
          referralCode: string;
          qualifiedReferralsCount?: number;
          qualifiedCount?: number;
          targetThreshold?: number;
          freeDownloadsEarned?: number;
        }>('/api/v1/affiliations/stats', { token: user.token }).catch(() => null),
      ]);

      const mapped: PurchasedItem[] = (libRes.purchases || []).map((p) => ({
        id: p.id,
        trackId: p.track?.id || p.trackId,
        title: p.track?.title || 'Titre acheté',
        artistName: p.track?.artist?.stageName || 'Artiste CashPlay',
        coverUrl: p.track?.release?.coverUrl || '/cashplay-logo.jpg',
        audioUrl: p.track?.audioMasterUrl || p.track?.audioPreviewUrl || '',
        durationSeconds: p.track?.durationSeconds || 180,
        priceXOF: p.pricePaid || p.track?.priceXOF || 200,
        purchaseDate: new Date(p.createdAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      }));

      setPurchases(mapped);
      if (affRes) {
        const count = affRes.qualifiedReferralsCount ?? affRes.qualifiedCount ?? 0;
        setAffiliationStats({
          qualifiedCount: count,
          targetThreshold: affRes.targetThreshold ?? 5,
          freeDownloadsEarned: affRes.freeDownloadsEarned ?? Math.floor(count / 5),
          referralCode: affRes.referralCode || user.referralCode,
        });
      }
    } catch (err: any) {
      setError(err.message || t('Impossible de charger votre bibliothèque', 'Unable to load your library'));
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.referralCode, lang]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const referralCode = affiliationStats?.referralCode || user?.referralCode || 'CASHPLAY-BF';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cashplay.africa';
  const referralLink = `${origin}/?ref=${referralCode}`;
  const qualifiedCount = affiliationStats?.qualifiedCount ?? 0;
  const threshold = affiliationStats?.targetThreshold ?? 5;
  const progressPct = Math.min(100, Math.round(((qualifiedCount % threshold || (qualifiedCount > 0 && qualifiedCount % threshold === 0 ? threshold : 0)) / threshold) * 100));

  const copyToClipboard = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(referralLink);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-32">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>{t("Retour à l'accueil", 'Back to home')}</span>
        </Link>

        {!user ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-[#008A3B] mb-3" />
            <h1 className="text-xl font-black text-white">{t('Connectez-vous pour accéder à « Mes Sons »', 'Sign in to access “My Tracks”')}</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              {t(
                'Retrouvez tous vos titres achetés par Mobile Money, votre lien de parrainage et vos crédits gratuits.',
                'Find all your tracks purchased via Mobile Money, your referral link, and your free credits.'
              )}
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              {t('Se connecter / Créer un compte', 'Sign In / Create Account')}
            </button>
          </div>
        ) : (
          <>
            {/* Identité visuelle distincte Mélomane / Auditeur */}
            <div className="keep-dark mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/40 via-zinc-900 to-zinc-950 p-6">
              <div>
                <span className="inline-flex items-center rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[10px] font-extrabold tracking-wider text-violet-300 uppercase mb-2">
                  {t('Espace Mélomane • Auditeur', 'Listener Space')}
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white">
                  {t('Ma Bibliothèque & Mes Achats', 'My Library & Purchases')}
                </h1>
                <p className="mt-1 text-xs text-gray-300">
                  {t(
                    'Retrouvez vos sons achetés en haute qualité et profitez du lecteur hors-ligne sur Android.',
                    'Enjoy your purchased tracks in high quality and offline playback on Android.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-center">
                  <div className="text-lg font-black text-white">{purchases.length}</div>
                  <div className="text-[10px] text-gray-400 uppercase font-bold">{t('Titres achetés', 'Purchased tracks')}</div>
                </div>
                <div className="rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/15 px-4 py-2.5 text-center">
                  <div className="text-lg font-black text-[#00D05B]">
                    {affiliationStats?.freeDownloadsEarned ?? 0}
                  </div>
                  <div className="text-[10px] text-gray-300 uppercase font-bold">{t('Offerts', 'Free')}</div>
                </div>
              </div>
            </div>

            {/* Programme d'Affiliation & Viralité */}
            <section className="keep-dark relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#006B2E]/60 via-zinc-900 to-black p-6 border border-[#008A3B]/30 shadow-xl mb-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-yellow-400/20 px-3 py-1 text-xs font-bold text-yellow-400 border border-yellow-400/30 mb-2">
                    <Gift className="h-3.5 w-3.5" />
                    <span>{t('Programme de Parrainage CashPlay', 'CashPlay Referral Program')}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {t("Partagez l'application, gagnez de la musique !", 'Share the app, earn free music!')}
                  </h2>
                  <p className="mt-1 text-xs text-gray-300 leading-relaxed">
                    {t('Invitez vos proches avec votre lien unique. Dès que ', 'Invite friends with your unique link. As soon as ')}
                    <strong>{t('5 personnes', '5 friends')}</strong>{' '}
                    {t('créent un compte et achètent un son, vous gagnez automatiquement ', 'sign up and buy a track, you automatically earn ')}
                    <strong>{t('1 téléchargement gratuit', '1 free download')}</strong>{' '}
                    {t('de votre choix !', 'of your choice!')}
                  </p>

                  {/* Jauge de progression */}
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex-1 bg-white/10 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-[#008A3B] h-full rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-white whitespace-nowrap">
                      {qualifiedCount} / {threshold} {t('acheteurs', 'buyers')}
                    </span>
                  </div>
                  {affiliationStats && affiliationStats.freeDownloadsEarned > 0 && (
                    <p className="mt-2 text-xs font-semibold text-yellow-300">
                      🎁 {affiliationStats.freeDownloadsEarned} {t('téléchargement(s) gratuit(s) débloqué(s) !', 'free download(s) unlocked!')}
                    </p>
                  )}
                </div>

                {/* Boîte Lien de Partage */}
                <div className="flex flex-col gap-2 min-w-[260px] rounded-xl bg-black/60 p-4 border border-white/10">
                  <span className="text-[11px] font-semibold text-gray-400">{t("Votre lien d'affiliation :", 'Your referral link:')}</span>
                  <div className="flex items-center justify-between rounded-lg bg-white/5 p-2 text-xs font-mono text-[#008A3B]">
                    <span className="truncate max-w-[180px]">{referralLink}</span>
                    <button onClick={copyToClipboard} className="text-gray-300 hover:text-white ml-2">
                      {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="flex gap-2 mt-1">
                    <a
                      href={`https://wa.me/?text=Découvre%20CashPlay%20Music%20et%20écoute%20nos%20artistes%20africains%20:%20${encodeURIComponent(referralLink)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-lg bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/30 py-1.5 text-center text-xs font-bold hover:bg-[#25D366]/30 transition"
                    >
                      WhatsApp
                    </a>
                    <button
                      onClick={copyToClipboard}
                      className="flex-1 rounded-lg bg-white/10 text-white py-1.5 text-center text-xs font-bold hover:bg-white/20 transition"
                    >
                      {copied ? t('Copié !', 'Copied!') : t('Copier', 'Copy')}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Bibliothèque « Mes Sons » */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Music className="h-5 w-5 text-[#008A3B]" />
                  <h2 className="text-xl font-black text-white">{t('Mes Sons Achetés', 'My Purchased Tracks')}</h2>
                </div>
                <span className="text-xs text-gray-400">{purchases.length} {t('titres acquis', 'tracks owned')}</span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center rounded-xl border border-white/10 bg-zinc-900/50 py-12 text-xs text-gray-400">
                  <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
                  {t('Chargement de votre bibliothèque...', 'Loading your library...')}
                </div>
              ) : error ? (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
                  {error}
                </div>
              ) : purchases.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-10 text-center text-xs text-gray-400">
                  {t("Vous n'avez pas encore acheté de morceau.", "You haven't purchased any track yet.")}{' '}
                  <Link href="/" className="text-[#008A3B] font-bold hover:underline">
                    {t('Découvrir le catalogue', 'Explore catalog')}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {purchases.map((track) => {
                    const isThisPlaying = isPlaying && currentTrack?.id === track.trackId;

                    return (
                      <div
                        key={track.id}
                        className="flex items-center justify-between gap-4 rounded-xl bg-zinc-900/70 border border-white/5 p-3.5 hover:border-[#008A3B]/30 hover:bg-zinc-800/80 transition"
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              playTrack({
                                id: track.trackId,
                                title: track.title,
                                artistName: track.artistName,
                                coverUrl: track.coverUrl,
                                audioUrl: track.audioUrl,
                                durationSeconds: track.durationSeconds,
                                priceXOF: track.priceXOF,
                                isPreview: false,
                                isPurchased: true,
                              })
                            }
                            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[#008A3B] text-white shadow hover:scale-105 hover:bg-[#006B2E] transition"
                          >
                            {isThisPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
                          </button>

                          <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                            <Image src={track.coverUrl} alt={track.title} fill className="object-cover" />
                          </div>

                          <div>
                            <h4 className="text-sm font-bold text-white">{track.title}</h4>
                            <p className="text-xs text-gray-400">{track.artistName}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-gray-400">
                          <span className="hidden sm:inline">{t('Acheté le', 'Purchased on')} {track.purchaseDate}</span>
                          <button
                            onClick={() => alert(t("Mode hors-ligne : disponible dans l'application mobile sécurisée CashPlay.", 'Offline mode: available in the secure CashPlay mobile app.'))}
                            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white hover:bg-[#008A3B] transition"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{t('Hors-ligne', 'Offline')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <AudioPlayer />
    </div>
  );
}
