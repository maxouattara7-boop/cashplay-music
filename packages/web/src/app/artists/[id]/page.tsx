'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { TrackCard, CatalogTrackItem } from '../../../components/home/TrackCard';
import { TrackDetailModal } from '../../../components/home/TrackDetailModal';
import { PurchaseModal, PurchaseTarget } from '../../../components/payments/PurchaseModal';
import { SupportArtistModal } from '../../../components/payments/SupportArtistModal';
import { AudioPlayer } from '../../../components/player/AudioPlayer';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { apiFetch } from '../../../lib/api';
import { ArrowLeft, CheckCircle, Disc, ExternalLink, Headphones, Heart, ShoppingBag } from 'lucide-react';

export default function PublicArtistPage() {
  const params = useParams<{ id: string }>();
  const artistId = params?.id;
  const { user } = useAuth();
  const { t } = useLanguage();

  const [artist, setArtist] = useState<any>(null);
  const [tracks, setTracks] = useState<CatalogTrackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<CatalogTrackItem | null>(null);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  useEffect(() => {
    if (!artistId) return;
    setLoading(true);
    apiFetch<{ artist: any }>(`/api/v1/artists/${artistId}/public`, { token: null })
      .then((res) => {
        const data = res.artist;
        setArtist(data);
        const mapped: CatalogTrackItem[] = (data?.tracks || []).map((t: any) => ({
          id: t.id,
          title: t.title,
          artistId: data.id,
          artistName: data.stageName,
          isVerifiedArtist: Boolean(data.isVerifiedArtist),
          coverUrl: t.release?.coverUrl || data.photoProUrl || '/cashplay-logo.jpg',
          genre: t.release?.genre || 'Afrobeats',
          priceXOF: t.priceXOF,
          previewUrl: t.audioPreviewUrl,
          streamCount: t.streamCount ?? 0,
          saleCount: t.saleCount ?? 0,
          viewCount: t.viewCount ?? 0,
          isExplicit: Boolean(t.isExplicit),
          featuringNames: t.featuringNames || null,
        }));
        setTracks(mapped);
      })
      .catch((err: any) => setError(err.message || 'Profil artiste introuvable'))
      .finally(() => setLoading(false));
  }, [artistId]);

  const totalStreams = tracks.reduce((s, t) => s + (t.streamCount ?? 0), 0);
  const totalSales = tracks.reduce((s, t) => s + (t.saleCount ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-28">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Retour au catalogue', 'Back to catalog')}</span>
        </Link>

        {loading ? (
          <p className="text-sm text-gray-400">{t('Chargement du profil artiste...', 'Loading artist profile...')}</p>
        ) : error || !artist ? (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
            {error || t('Profil artiste introuvable', 'Artist profile not found')}
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#008A3B]/20 via-zinc-900 to-zinc-950 p-6 sm:p-8 mb-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#008A3B] bg-zinc-800 text-3xl font-black text-white">
                  {artist.photoProUrl ? (
                    <img
                      src={artist.photoProUrl}
                      alt={artist.stageName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (artist.stageName || 'A').slice(0, 1).toUpperCase()
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-black text-white">
                      {artist.stageName}
                    </h1>
                    {artist.isVerifiedArtist ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#008A3B]/20 border border-[#008A3B]/40 px-2.5 py-0.5 text-xs font-bold text-[#00D05B]">
                        <CheckCircle className="h-3.5 w-3.5" />
                        {t('Artiste vérifié', 'Verified Artist')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-xs font-semibold text-gray-300">
                        {t('Artiste non vérifié', 'Unverified Artist')}
                      </span>
                    )}
                    {artist.labelName && (
                      <span className="rounded-full bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                        Label : {artist.labelName}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSupportModalOpen(true)}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-black text-black hover:bg-amber-400 transition shadow-md shadow-amber-500/20"
                    >
                      <Heart className="h-3.5 w-3.5 fill-black" />
                      <span>{t("Soutenir l'artiste", 'Support artist')}</span>
                    </button>
                  </div>

                  {artist.bio && (
                    <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-w-2xl">
                      {artist.bio}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <Disc className="h-3.5 w-3.5 text-[#008A3B]" />
                      {tracks.length} {t('titres en ligne', 'tracks online')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Headphones className="h-3.5 w-3.5 text-[#008A3B]" />
                      {totalStreams} {t('écoutes', 'plays')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShoppingBag className="h-3.5 w-3.5 text-yellow-400" />
                      {totalSales} {t('achats', 'sales')}
                    </span>
                  </div>

                  {(artist.facebookUrl || artist.snapchatUrl || artist.youtubeUrl) && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {artist.facebookUrl && (
                        <a
                          href={artist.facebookUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20 transition"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {artist.snapchatUrl && (
                        <a
                          href={artist.snapchatUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20 transition"
                        >
                          <span>Snapchat</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {artist.youtubeUrl && (
                        <a
                          href={artist.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20 transition"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-black text-white mb-4">{t("Catalogue de l'artiste", "Artist's Catalog")}</h2>
              {tracks.length === 0 ? (
                <p className="text-sm text-gray-400">{t('Aucune œuvre publiée pour le moment.', 'No releases published yet.')}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
                  {tracks.map((track) => (
                    <TrackCard
                      key={track.id}
                      track={track}
                      onOpenDetail={(t) => setSelectedTrack(t)}
                      onBuyClick={(t) =>
                        setPurchaseTarget({
                          id: t.id,
                          title: t.title,
                          artistName: t.artistName,
                          coverUrl: t.coverUrl,
                          priceXOF: t.priceXOF,
                          targetType: 'TRACK',
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <AudioPlayer />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <TrackDetailModal
        track={selectedTrack}
        isOpen={Boolean(selectedTrack)}
        onClose={() => setSelectedTrack(null)}
        onBuy={(t, isVip) =>
          setPurchaseTarget({
            id: t.id,
            title: isVip ? `${t.title} (Fan VIP)` : t.title,
            artistName: t.artistName,
            coverUrl: t.coverUrl,
            priceXOF: t.priceXOF,
            isVipFlexible: isVip,
            targetType: 'TRACK',
          })
        }
      />
      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onSuccess={(t) => {
          setTracks((prev) =>
            prev.map((item) =>
              item.id === t.id ? { ...item, saleCount: (item.saleCount ?? 0) + 1 } : item
            )
          );
        }}
      />
      <SupportArtistModal
        artistId={artist?.id || null}
        artistName={artist?.stageName || 'Artiste'}
        isOpen={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        onRequireAuth={() => setAuthModalOpen(true)}
      />
    </div>
  );
}
