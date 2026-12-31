'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Play, Pause, Shuffle, ListOrdered, Disc3, Loader2 } from 'lucide-react';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { AudioPlayer } from '../../../components/player/AudioPlayer';
import { useAuth } from '../../../context/AuthContext';
import { useAudio } from '../../../context/AudioContext';
import { useLanguage } from '../../../context/LanguageContext';
import { apiFetch } from '../../../lib/api';

export default function PurchasedReleasePlaylistPage() {
  const params = useParams();
  const releaseId = (params?.id as string) || '';
  const { user } = useAuth();
  const { playTrack, currentTrack, isPlaying } = useAudio();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [release, setRelease] = useState<any>(null);
  const [isPurchased, setIsPurchased] = useState(false);
  const [loading, setLoading] = useState(true);
  const [shuffleMode, setShuffleMode] = useState(false);

  useEffect(() => {
    if (!releaseId) return;
    const load = async () => {
      setLoading(true);
      try {
        const rel = await apiFetch<any>(`/api/v1/releases/${releaseId}`, { token: null });
        setRelease(rel);
        if (user?.token) {
          const lib = await apiFetch<{ purchases: any[] }>('/api/v1/tracks/library/me', {
            token: user.token,
          }).catch(() => ({ purchases: [] }));
          const ownedTrackIds = new Set((lib.purchases || []).map((p) => p.trackId));
          const tracks = rel?.tracks || [];
          setIsPurchased(tracks.length > 0 && tracks.some((t: any) => ownedTrackIds.has(t.id)));
        }
      } catch {
        setRelease(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [releaseId, user?.token]);

  const handlePlayTrack = (t: any) => {
    playTrack({
      id: t.id,
      title: t.title,
      artistName: release?.artist?.stageName || release?.label?.labelName || 'Artiste CashPlay',
      coverUrl: release?.coverUrl || '/cashplay-logo.jpg',
      audioUrl: isPurchased ? t.audioMasterUrl || t.audioPreviewUrl : t.audioPreviewUrl,
      durationSeconds: isPurchased ? t.durationSeconds || 200 : 30,
      priceXOF: release?.priceXOF || t.priceXOF || 500,
      isPreview: !isPurchased,
      isPurchased,
      genre: release?.genre,
    });
  };

  const handlePlayAll = (shuffle: boolean) => {
    const tracks = [...(release?.tracks || [])];
    if (tracks.length === 0) return;
    setShuffleMode(shuffle);
    const chosen = shuffle ? tracks[Math.floor(Math.random() * tracks.length)] : tracks[0];
    handlePlayTrack(chosen);
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-28">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/my-library"
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Retour à Mes Sons', 'Back to My Tracks')}</span>
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
            {t('Chargement de l’album...', 'Loading album...')}
          </div>
        ) : !release ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-zinc-900 p-8 text-center text-sm text-gray-400">
            {t('Album / EP introuvable.', 'Album / EP not found.')}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 rounded-3xl border border-[#008A3B]/35 bg-gradient-to-br from-[#008A3B]/15 via-zinc-900 to-zinc-950 p-6">
              <img
                src={release.coverUrl || '/cashplay-logo.jpg'}
                alt={release.title}
                className="h-44 w-44 rounded-2xl object-cover border border-white/15 shadow-2xl"
              />
              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#008A3B]/20 px-3 py-1 text-[11px] font-bold text-[#00D05B] mb-2">
                  <Disc3 className="h-3.5 w-3.5" />
                  <span>
                    {release.type} • {release.genre}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white">{release.title}</h1>
                <p className="text-sm text-gray-300 mt-1">
                  {release.artist?.stageName || release.label?.labelName || 'Artiste CashPlay'} •{' '}
                  {(release.tracks || []).length} {t('titre(s)', 'track(s)')}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePlayAll(false)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                  >
                    <ListOrdered className="h-4 w-4" />
                    <span>{t('Lire dans l’ordre', 'Play in order')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlayAll(true)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
                      shuffleMode
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>{t('Mode aléatoire', 'Shuffle')}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 space-y-2">
              {(release.tracks || []).map((t: any, idx: number) => {
                const active = isPlaying && currentTrack?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handlePlayTrack(t)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${
                      active
                        ? 'bg-[#008A3B]/20 border border-[#008A3B]/40'
                        : 'bg-black/40 border border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-bold text-gray-400 w-5">{idx + 1}.</span>
                      <span className="text-sm font-bold text-white truncate">
                        {t.title} {t.isExplicit ? '[E]' : ''}
                      </span>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#008A3B] text-white">
                      {active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <AudioPlayer />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
