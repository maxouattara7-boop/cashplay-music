'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '../components/navigation/Navbar';
import { HeroBanner } from '../components/home/HeroBanner';
import { PreOrderSection, PreOrderItem } from '../components/home/PreOrderSection';
import { TrackCard, CatalogTrackItem } from '../components/home/TrackCard';
import { TrackDetailModal } from '../components/home/TrackDetailModal';
import { AudioPlayer } from '../components/player/AudioPlayer';
import { ConversionPopup } from '../components/auth/ConversionPopup';
import { AuthModal } from '../components/auth/AuthModal';
import { PurchaseModal, PurchaseTarget } from '../components/payments/PurchaseModal';
import { PaymentReminderPopup } from '../components/payments/PaymentReminderPopup';
import { CashPlayersSection } from '../components/community/CashPlayersSection';
import { PlaylistsDiscoverySection } from '../components/home/PlaylistsDiscoverySection';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch } from '../lib/api';
import { Flame, Loader2, RefreshCw } from 'lucide-react';

const genresList = [
  'Tous',
  'Afrobeats',
  'Afro-Rap',
  'Mandingue',
  'Coupé-Décalé',
  'Hip-Hop Africain',
  'Reggae',
  'Gospel',
  'Traditionnel',
  'Tradi-moderne',
  'Zouglou',
  'Amapiano',
];

function formatPreOrderDays(officialReleaseDate?: string | null): { days: number; formatted: string } {
  if (!officialReleaseDate) {
    return { days: 7, formatted: 'Bientôt' };
  }
  const target = new Date(officialReleaseDate);
  const diffMs = target.getTime() - Date.now();
  const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const formatted = target.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return { days, formatted };
}

export default function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { show30SecConversionModal, close30SecModal } = useAudio();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);
  const [selectedTrackForDetail, setSelectedTrackForDetail] = useState<CatalogTrackItem | null>(null);

  const [preOrders, setPreOrders] = useState<PreOrderItem[]>([]);
  const [catalog, setCatalog] = useState<CatalogTrackItem[]>([]);
  const [recommendations, setRecommendations] = useState<CatalogTrackItem[]>([]);
  const [purchasedTrackIds, setPurchasedTrackIds] = useState<string[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tracksRes, releasesRes] = await Promise.all([
        apiFetch<{ tracks: any[] }>('/api/v1/tracks', { token: user?.token || null }),
        apiFetch<{ releases: any[] }>('/api/v1/releases?preOrder=true', { token: null }),
      ]);

      const mappedCatalog: CatalogTrackItem[] = (tracksRes.tracks || []).map((t) => ({
        id: t.id,
        title: t.title,
        artistId: t.artist?.id,
        artistName: t.artist?.stageName || t.release?.label?.labelName || 'Artiste CashPlay',
        isVerifiedArtist: Boolean(t.artist?.isVerifiedArtist),
        coverUrl: t.release?.coverUrl || '/cashplay-logo.jpg',
        genre: t.release?.genre || 'Afrobeats',
        priceXOF: t.priceXOF,
        previewUrl: t.audioPreviewUrl,
        streamCount: t.streamCount ?? 0,
        saleCount: t.saleCount ?? 0,
        viewCount: t.viewCount ?? 0,
        likeCount: t.likeCount ?? 0,
        likedByMe: Boolean(t.likedByMe),
        isExplicit: Boolean(t.isExplicit),
        featuringNames: t.featuringNames || null,
        releaseId: t.release?.id,
        releaseType: t.release?.type,
        releaseTitle: t.release?.title,
        releasePriceXOF: t.release?.priceXOF || 0,
        releaseTracks: t.release?.tracks || [],
      }));

      const mappedPreOrders: PreOrderItem[] = (releasesRes.releases || [])
        .filter((r) => r.tracks && r.tracks.length > 0)
        .map((r) => {
          const leadTrack = r.tracks[0];
          const { days, formatted } = formatPreOrderDays(r.officialReleaseDate);
          return {
            id: leadTrack.id,
            title: r.title,
            artistId: r.artist?.id,
            artistName: r.artist?.stageName || r.label?.labelName || 'Artiste CashPlay',
            coverUrl: r.coverUrl || '/cashplay-logo.jpg',
            genre: r.genre || 'Afrobeats',
            priceXOF: leadTrack.priceXOF,
            previewUrl: leadTrack.audioPreviewUrl,
            streamCount: leadTrack.streamCount ?? 0,
            saleCount: leadTrack.saleCount ?? 0,
            viewCount: leadTrack.viewCount ?? 0,
            isExplicit: Boolean(leadTrack.isExplicit),
            featuringNames: leadTrack.featuringNames || null,
            daysRemaining: days,
            officialDateFormatted: formatted,
          };
        });

      setCatalog(mappedCatalog);
      setPreOrders(mappedPreOrders);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger le catalogue musical');
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  const loadUserPurchases = useCallback(async () => {
    if (!user?.token) {
      setPurchasedTrackIds([]);
      return;
    }
    try {
      const data = await apiFetch<{ purchases: any[] }>('/api/v1/tracks/library/me', {
        token: user.token,
      });
      setPurchasedTrackIds((data.purchases || []).map((p) => p.trackId));
    } catch {
      // Ignore silently if token expired
    }
  }, [user?.token]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('q');
      if (q) setSearchQuery(q);
    }
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadUserPurchases();
  }, [loadUserPurchases]);

  useEffect(() => {
    if (typeof window === 'undefined' || catalog.length === 0) return;
    const trackParam = new URLSearchParams(window.location.search).get('track');
    if (trackParam) {
      const found = catalog.find((item) => item.id === trackParam);
      if (found) {
        setSelectedTrackForDetail(found);
      }
    }
  }, [catalog]);

  useEffect(() => {
    if (!user?.token) {
      setRecommendations([]);
      return;
    }
    apiFetch<{ tracks: any[] }>('/api/v1/tracks/recommendations', { token: user.token })
      .then((res) => {
        const mapped: CatalogTrackItem[] = (res.tracks || []).map((t) => ({
          id: t.id,
          title: t.title,
          artistId: t.artist?.id,
          artistName: t.artist?.stageName || t.release?.label?.labelName || 'Artiste CashPlay',
          isVerifiedArtist: Boolean(t.artist?.isVerifiedArtist),
          coverUrl: t.release?.coverUrl || '/cashplay-logo.jpg',
          genre: t.release?.genre || 'Afrobeats',
          priceXOF: t.priceXOF,
          previewUrl: t.audioPreviewUrl,
          streamCount: t.streamCount ?? 0,
          saleCount: t.saleCount ?? 0,
          viewCount: t.viewCount ?? 0,
          isExplicit: Boolean(t.isExplicit),
          featuringNames: t.featuringNames || null,
        }));
        setRecommendations(mapped.slice(0, 10));
      })
      .catch(() => setRecommendations([]));
  }, [user?.token, purchasedTrackIds.length]);

  const recordTrackView = useCallback(
    (trackId: string) => {
      if (purchasedTrackIds.includes(trackId)) return;
      apiFetch(`/api/v1/tracks/${trackId}/view`, { method: 'POST', token: null }).catch(() => null);
    },
    [purchasedTrackIds]
  );

  const filteredCatalog = catalog.filter((t) => {
    const matchesGenre =
      selectedGenre === 'Tous' || t.genre.toLowerCase().includes(selectedGenre.toLowerCase());
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.artistName.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q);
    return matchesGenre && matchesSearch;
  });

  const mostStreamed = [...catalog]
    .sort((a, b) => (b.streamCount || 0) - (a.streamCount || 0))
    .slice(0, 4);

  const topSelling = [...catalog]
    .sort((a, b) => (b.saleCount || 0) - (a.saleCount || 0))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-32">
      {/* Navigation */}
      <Navbar
        onOpenAuth={() => setAuthModalOpen(true)}
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        {/* Résultats de recherche synchronisés en temps réel */}
        {searchQuery.trim().length > 0 && (
          <section className="mb-10 rounded-2xl border border-[#008A3B]/40 bg-zinc-900/90 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-black text-white">
                {t('Résultats pour', 'Results for')} « {searchQuery.trim()} » ({filteredCatalog.length})
              </h2>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-[#00D05B] hover:underline"
              >
                {t('Effacer la recherche', 'Clear search')}
              </button>
            </div>
            {filteredCatalog.length === 0 ? (
              <p className="text-xs text-gray-400">
                {t('Aucun titre ou artiste trouvé pour cette recherche.', 'No track or artist found for this search.')}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
                {filteredCatalog.map((track) => (
                  <TrackCard
                    key={`search-${track.id}`}
                    track={track}
                    onPreviewPlay={(t) => {
                      recordTrackView(t.id);
                    }}
                    onOpenDetail={(t) => {
                      recordTrackView(t.id);
                      setSelectedTrackForDetail(t);
                    }}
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
        )}

        {/* Hero Section */}
        <HeroBanner
          onExploreClick={() => {
            const el = document.getElementById('catalog-section');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onDistributeClick={() => setAuthModalOpen(true)}
        />

        {/* Section Exclus & nouveautés */}
        <div id="preorders-section">
          <PreOrderSection
            items={preOrders}
            onTrackPreview={(id) => recordTrackView(id)}
            onOpenDetail={(item) => {
              recordTrackView(item.id);
              setSelectedTrackForDetail({
                id: item.id,
                title: item.title,
                artistId: item.artistId,
                artistName: item.artistName,
                coverUrl: item.coverUrl,
                genre: item.genre,
                priceXOF: item.priceXOF,
                previewUrl: item.previewUrl,
                streamCount: item.streamCount ?? 0,
                saleCount: item.saleCount ?? 0,
                viewCount: item.viewCount ?? 0,
                isExplicit: item.isExplicit,
                featuringNames: item.featuringNames,
              });
            }}
            onPreOrderClick={(item) =>
              setPurchaseTarget({
                id: item.id,
                title: item.title,
                artistName: item.artistName,
                coverUrl: item.coverUrl,
                priceXOF: item.priceXOF,
                targetType: 'TRACK',
              })
            }
          />
        </div>

        {/* Selon vos achats précédents (algorithme de recommandation) */}
        {recommendations.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl sm:text-2xl font-black text-white mb-5">
              {t('Selon vos achats précédents', 'Based on your previous purchases')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {recommendations.map((track) => (
                <TrackCard
                  key={`rec-${track.id}`}
                  track={track}
                  onPreviewPlay={(t) => {
                    recordTrackView(t.id);
                  }}
                  onOpenDetail={(t) => {
                    recordTrackView(t.id);
                    setSelectedTrackForDetail(t);
                  }}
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
          </section>
        )}

        {/* Toute la musique disponible */}
        <section id="catalog-section" className="mt-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#008A3B]" />
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {t('Toute la musique disponible', 'All Available Music')}
                </h2>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {t(
                  'Écoutez des extraits de 30 secondes maximum et achetez vos titres favoris',
                  'Listen to 30-second previews and buy your favorite tracks'
                )}
              </p>
            </div>

            {/* Filtres par genre */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
              {genresList.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                    selectedGenre === genre
                      ? 'bg-[#008A3B] text-white shadow-md'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {genre === 'Tous' ? t('Tous', 'All') : genre}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-zinc-900/50 py-16 text-gray-400">
              <Loader2 className="h-7 w-7 animate-spin text-[#008A3B] mb-2" />
              <p className="text-xs">{t('Chargement du catalogue CashPlay Music...', 'Loading CashPlay Music catalog...')}</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 py-12 px-4 text-center">
              <p className="text-sm font-semibold text-red-300">{error}</p>
              <button
                onClick={loadCatalog}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#008A3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('Réessayer', 'Retry')}</span>
              </button>
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-900/50 py-12 text-center text-xs text-gray-400">
              {t('Aucun titre ne correspond à votre filtre pour le moment.', 'No track matches your filter yet.')}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
              {filteredCatalog.map((track) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  onPreviewPlay={(t) => {
                    recordTrackView(t.id);
                  }}
                  onOpenDetail={(t) => {
                    recordTrackView(t.id);
                    setSelectedTrackForDetail(t);
                  }}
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

        {/* Les plus écoutées */}
        {mostStreamed.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl sm:text-2xl font-black text-white mb-5">{t('Les plus écoutées', 'Most Played')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              {mostStreamed.map((track) => (
                <TrackCard
                  key={`stream-${track.id}`}
                  track={track}
                  onPreviewPlay={(t) => {
                    recordTrackView(t.id);
                  }}
                  onOpenDetail={(t) => {
                    recordTrackView(t.id);
                    setSelectedTrackForDetail(t);
                  }}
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
          </section>
        )}

        {/* Top Vente */}
        {topSelling.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl sm:text-2xl font-black text-white mb-5">{t('Top Vente', 'Top Selling')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              {topSelling.map((track) => (
                <TrackCard
                  key={`top-${track.id}`}
                  track={track}
                  onPreviewPlay={(t) => {
                    recordTrackView(t.id);
                  }}
                  onOpenDetail={(t) => {
                    recordTrackView(t.id);
                    setSelectedTrackForDetail(t);
                  }}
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
          </section>
        )}

        {/* Section Playlists et découverte (avant l'espace publicitaire) */}
        <PlaylistsDiscoverySection
          onBuyPlaylist={(target) => setPurchaseTarget(target)}
          onRequireAuth={() => setAuthModalOpen(true)}
        />

        {/* Communauté Les CashPlayers en bas de la page d'accueil */}
        <section className="mt-16">
          <CashPlayersSection
            compact
            user={user}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        </section>
      </main>

      {/* Lecteur Audio Persistant en bas d'écran */}
      <AudioPlayer
        onBuyTrack={(trackId) => {
          const found = catalog.find((t) => t.id === trackId);
          if (found) {
            setPurchaseTarget({
              id: found.id,
              title: found.title,
              artistName: found.artistName,
              coverUrl: found.coverUrl,
              priceXOF: found.priceXOF,
              targetType: 'TRACK',
            });
          }
        }}
      />

      {/* Popup de conversion déclenché à 30 secondes d'écoute anonyme */}
      <ConversionPopup
        isOpen={show30SecConversionModal && !user}
        onClose={close30SecModal}
        onOpenRegister={() => setAuthModalOpen(true)}
      />

      {/* Modale d'Authentification / Inscription */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      {/* Fiche Détail Titre / Modal avec Commentaires Réservés */}
      <TrackDetailModal
        track={selectedTrackForDetail}
        isOpen={Boolean(selectedTrackForDetail)}
        onClose={() => {
          setSelectedTrackForDetail(null);
          if (typeof window !== 'undefined' && window.location.search.includes('track=')) {
            window.history.replaceState({}, '', '/');
          }
        }}
        isPurchased={Boolean(selectedTrackForDetail && purchasedTrackIds.includes(selectedTrackForDetail.id))}
        onBuy={(t, isVip) => {
          if (!user?.token) {
            setAuthModalOpen(true);
            return;
          }
          const isBundle =
            !isVip &&
            Boolean(t.releaseId) &&
            (t.releaseType === 'EP' || t.releaseType === 'ALBUM') &&
            (t.releaseTracks?.length || 0) > 1;
          setPurchaseTarget({
            id: isBundle ? t.releaseId! : t.id,
            title: isVip
              ? `${t.title} (Fan VIP)`
              : isBundle
                ? `${t.releaseTitle || t.title} (${t.releaseType})`
                : t.title,
            artistName: t.artistName,
            coverUrl: t.coverUrl,
            priceXOF: isBundle && (t.releasePriceXOF || 0) > 0 ? t.releasePriceXOF! : t.priceXOF,
            isVipFlexible: isVip,
            targetType: isBundle ? 'RELEASE_BUY' : 'TRACK',
          });
        }}
      />

      {/* Relances d'abandon de paiement (30s, 24h, 72h) */}
      <PaymentReminderPopup
        authToken={user?.token}
        purchasedTrackIds={purchasedTrackIds}
        onBuyTarget={(target) => {
          if (!user?.token) {
            setAuthModalOpen(true);
            return;
          }
          setPurchaseTarget(target);
        }}
      />

      {/* Modale d'Achat Mobile Money SasPay */}
      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onSuccess={(t) => {
          setPurchasedTrackIds((prev) => (prev.includes(t.id) ? prev : [...prev, t.id]));
          setCatalog((prev) =>
            prev.map((item) =>
              item.id === t.id ? { ...item, saleCount: (item.saleCount ?? 0) + 1 } : item
            )
          );
          loadUserPurchases();
          loadCatalog();
        }}
      />
    </div>
  );
}
