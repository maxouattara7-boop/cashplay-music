import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
  Share,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileAudio } from '../services/audioManager.service';
import { mobileApi } from '../services/api.service';
import { MobilePlaylistsSection } from '../components/MobilePlaylistsSection';

const { width } = Dimensions.get('window');
const cardWidth = (width - 40) / 2;

interface HomeScreenProps {
  authToken?: string;
  onOpenDrawer: () => void;
  onNavigateToLibrary: () => void;
  onNavigateToProfile: () => void;
  onNavigateToCashPlayers?: () => void;
  onSelectTrack?: (track: any) => void;
  onOpenArtist?: (artistId: string) => void;
  showSearch?: boolean;
}

interface CatalogTrackCard {
  id: string;
  title: string;
  artistId?: string;
  artist: string;
  genre: string;
  priceXOF: string;
  priceNumber: number;
  salesCount: number;
  streamCount: number;
  viewCount: number;
  likeCount?: number;
  likedByMe?: boolean;
  coverUrl: string;
  audioUri: string;
  isPreOrder: boolean;
  isExplicit: boolean;
  featuringNames?: string | null;
  releaseTracks?: any[];
  days?: number;
}

const HERO_IMAGES = [
  require('../../assets/images/hero-office.jpg'),
  require('../../assets/images/hero-jogging.jpg'),
  require('../../assets/images/hero-meditation.jpg'),
  require('../../assets/images/hero-party.jpg'),
];

const MOBILE_GENRES = [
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
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  authToken,
  onOpenDrawer,
  onNavigateToLibrary,
  onNavigateToProfile,
  onNavigateToCashPlayers,
  onSelectTrack,
  onOpenArtist,
  showSearch = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'STREAMS' | 'POPULAR'>('ALL');
  const [selectedGenre, setSelectedGenre] = useState<string>('Tous');
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [catalogTracks, setCatalogTracks] = useState<CatalogTrackCard[]>([]);
  const [exclusives, setExclusives] = useState<CatalogTrackCard[]>([]);
  const [recommendations, setRecommendations] = useState<CatalogTrackCard[]>([]);
  const [communityPosts, setCommunityPosts] = useState<any[]>([]);
  const [communityVisibleCount, setCommunityVisibleCount] = useState(5);
  const [activeAd, setActiveAd] = useState<{ imageUrl: string; targetUrl?: string | null } | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCatalog = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg('');

    try {
      const [{ tracks }, preRes] = await Promise.all([
        mobileApi.getTracks(undefined, authToken),
        mobileApi.getPreOrders().catch(() => ({ releases: [] })),
      ]);
      const mapped: CatalogTrackCard[] = (tracks || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        artistId: t.artist?.id,
        artist: t.artist?.stageName || t.release?.label?.labelName || 'Artiste CashPlay',
        genre: t.release?.genre || 'Afrobeats',
        priceXOF: `${t.priceXOF} XOF`,
        priceNumber: Number(t.priceXOF) || 200,
        salesCount: t.saleCount ?? 0,
        streamCount: t.streamCount ?? 0,
        viewCount: t.viewCount ?? 0,
        likeCount: t.likeCount ?? 0,
        likedByMe: Boolean(t.likedByMe),
        coverUrl:
          t.release?.coverUrl ||
          'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        audioUri: t.audioPreviewUrl,
        isPreOrder: Boolean(t.isPreOrder || t.release?.isPreOrder),
        isExplicit: Boolean(t.isExplicit),
        featuringNames: t.featuringNames || null,
        releaseTracks: t.release?.tracks || [],
      }));
      setCatalogTracks(mapped);

      const mappedExclusives: CatalogTrackCard[] = (preRes.releases || [])
        .filter((r: any) => r.tracks && r.tracks.length > 0)
        .map((r: any) => {
          const lead = r.tracks[0];
          return {
            id: lead.id,
            title: r.title,
            artistId: r.artist?.id,
            artist: r.artist?.stageName || r.label?.labelName || 'Artiste CashPlay',
            genre: r.genre || 'Afrobeats',
            priceXOF: `${lead.priceXOF} XOF`,
            priceNumber: Number(lead.priceXOF) || 200,
            salesCount: lead.saleCount ?? 0,
            streamCount: lead.streamCount ?? 0,
            viewCount: lead.viewCount ?? 0,
            likeCount: lead.likeCount ?? 0,
            likedByMe: Boolean(lead.likedByMe),
            coverUrl:
              r.coverUrl ||
              'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
            audioUri: lead.audioPreviewUrl,
            isPreOrder: true,
            isExplicit: Boolean(lead.isExplicit),
            featuringNames: lead.featuringNames || null,
            releaseTracks: r.tracks || [],
          };
        });
      setExclusives(mappedExclusives);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Impossible de contacter le serveur CashPlay.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    mobileApi
      .getCommunityPosts(authToken)
      .then((res) => setCommunityPosts(res.posts || []))
      .catch(() => null);
    mobileApi
      .getActiveAd()
      .then((res) => {
        if (res.ad?.imageUrl) setActiveAd(res.ad);
      })
      .catch(() => null);
    if (authToken) {
      mobileApi
        .getRecommendations(authToken)
        .then((res) => {
          const mapped: CatalogTrackCard[] = (res.tracks || []).map((t: any) => ({
            id: t.id,
            title: t.title,
            artistId: t.artist?.id,
            artist: t.artist?.stageName || t.release?.label?.labelName || 'Artiste CashPlay',
            genre: t.release?.genre || 'Afrobeats',
            priceNumber: t.priceXOF,
            priceXOF: `${t.priceXOF} FCFA`,
            salesCount: t.saleCount ?? 0,
            streamCount: t.streamCount ?? 0,
            viewCount: t.viewCount ?? 0,
            likeCount: t.likeCount ?? 0,
            likedByMe: Boolean(t.likedByMe),
            isExplicit: Boolean(t.isExplicit),
            featuringNames: t.featuringNames || null,
            coverUrl:
              t.release?.coverUrl ||
              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400',
            audioUri: t.audioPreviewUrl,
            previewUrl: t.audioPreviewUrl,
            isPreOrder: Boolean(t.release?.isPreOrder),
          }));
          setRecommendations(mapped.slice(0, 10));
        })
        .catch(() => null);
    }
  }, [loadCatalog, authToken]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % 4);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const featuredBanners = [
    {
      id: 'banner-1',
      badge: 'AU BUREAU',
      title: 'Écoutez la meilleure musique africaine',
      subtitle: 'Extraits de 30s • Paiement Orange Money, Moov & Wave',
    },
    {
      id: 'banner-2',
      badge: 'AU SPORT',
      title: 'Vibrez avec vos artistes préférés',
      subtitle: 'Écoute fluide & coffre hors-ligne chiffré',
    },
    {
      id: 'banner-3',
      badge: 'EN DÉTENTE',
      title: 'La musique prend de la valeur.',
      subtitle: 'Achetez vos singles, EPs et albums en un geste',
    },
    {
      id: 'banner-4',
      badge: 'EN SOIRÉE',
      title: 'Exclus & nouveautés du continent',
      subtitle: 'Découvrez les hits et top ventes CashPlay',
    },
  ];

  const activeBanner = featuredBanners[activeBannerIdx];

  const filteredTracks = [...catalogTracks]
    .filter((track) => {
      if (
        selectedGenre !== 'Tous' &&
        !track.genre.toLowerCase().includes(selectedGenre.toLowerCase())
      ) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.genre.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (selectedFilter === 'POPULAR') return b.salesCount - a.salesCount;
      if (selectedFilter === 'STREAMS') return b.streamCount - a.streamCount;
      return 0;
    });

  const handlePlayTrack = (track: any) => {
    mobileAudio.loadTrack({
      id: track.id,
      title: track.title,
      artistName: track.artist,
      coverUrl: track.coverUrl,
      audioUri: track.audioUri,
      durationSeconds: 30,
      isPreview: true,
    });
    mobileAudio.play();
  };

  const handleToggleLike = async (trackId: string) => {
    if (!authToken) {
      Alert.alert('Connexion requise', 'Connectez-vous pour aimer ce morceau.');
      return;
    }
    const updateList = (list: CatalogTrackCard[], nextLiked?: boolean, nextCount?: number) =>
      list.map((t) => {
        if (t.id !== trackId) return t;
        const wasLiked = Boolean(t.likedByMe);
        const curCount = t.likeCount ?? 0;
        return {
          ...t,
          likedByMe: nextLiked !== undefined ? nextLiked : !wasLiked,
          likeCount:
            nextCount !== undefined
              ? nextCount
              : wasLiked
                ? Math.max(0, curCount - 1)
                : curCount + 1,
        };
      });

    setCatalogTracks((prev) => updateList(prev));
    setExclusives((prev) => updateList(prev));
    setRecommendations((prev) => updateList(prev));

    try {
      const res = await mobileApi.toggleTrackLike(trackId, authToken);
      setCatalogTracks((prev) => updateList(prev, res.likedByMe, res.likeCount));
      setExclusives((prev) => updateList(prev, res.likedByMe, res.likeCount));
      setRecommendations((prev) => updateList(prev, res.likedByMe, res.likeCount));
    } catch {
      // Revert if network error
      setCatalogTracks((prev) => updateList(prev));
      setExclusives((prev) => updateList(prev));
      setRecommendations((prev) => updateList(prev));
    }
  };

  const handleShareTrack = async (item: CatalogTrackCard) => {
    try {
      const shareUrl = `https://cashplay-music.onrender.com/?track=${encodeURIComponent(item.id)}`;
      await Share.share({
        message: `Écoute et achète "${item.title}" de ${item.artist} sur CashPlay Music : ${shareUrl}`,
        url: shareUrl,
      });
    } catch {
      // Ignore si annulé
    }
  };

  return (
    <View style={styles.container}>
      {/* Barre de Recherche dépliable */}
      {showSearch && (
        <View style={styles.searchBarContainer}>
          <TextInput
            placeholder="Rechercher artiste, titre, album..."
            placeholderTextColor="#71717A"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Text style={{ color: '#A1A1AA', fontSize: 13 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadCatalog(true)}
            tintColor={CashPlayColors.primary}
          />
        }
      >
        {/* 2. CARROUSEL BANNIÈRE AVEC IMAGES (rotation toutes les 5 secondes) */}
        <View style={{ paddingHorizontal: 14, marginBottom: 14 }}>
          <View style={[styles.bannerCard, { width: '100%', marginRight: 0, overflow: 'hidden', padding: 0 }]}>
            <Image
              source={HERO_IMAGES[activeBannerIdx]}
              style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.45 }}
              resizeMode="cover"
            />
            <View style={{ padding: 18, backgroundColor: 'rgba(0,0,0,0.45)' }}>
              <Text style={styles.bannerTitle}>{activeBanner.title}</Text>
              <Text style={styles.bannerSubtitle}>{activeBanner.subtitle}</Text>
            </View>
          </View>
        </View>

        {/* EXCLUS & NOUVEAUTÉS */}
        {exclusives.length > 0 && (
          <View style={{ marginBottom: 14 }}>
            <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '900', paddingHorizontal: 16, marginBottom: 8 }}>
              Exclus &amp; nouveautés
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 10 }}>
              {exclusives.map((ex) => (
                <TouchableOpacity
                  key={`ex-${ex.id}`}
                  style={{ width: 150, backgroundColor: '#121316', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#27272A' }}
                  onPress={() => {
                    mobileApi.recordTrackView(ex.id);
                    onSelectTrack?.({ ...ex, priceXOF: ex.priceNumber });
                  }}
                >
                  <Image source={{ uri: ex.coverUrl }} style={{ width: '100%', height: 110, borderRadius: 10, marginBottom: 8 }} />
                  <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800' }} numberOfLines={1}>{ex.title}</Text>
                  <TouchableOpacity
                    disabled={!ex.artistId || !onOpenArtist}
                    onPress={() => ex.artistId && onOpenArtist?.(ex.artistId)}
                  >
                    <Text style={{ color: '#A1A1AA', fontSize: 11 }} numberOfLines={1}>{ex.artist}</Text>
                  </TouchableOpacity>
                  <Text style={{ color: '#71717A', fontSize: 10, marginTop: 3 }}>
                    👁 {ex.viewCount} vues • 🎧 {ex.streamCount} écoutes • 🛒 {ex.salesCount} achats
                  </Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '800' }}>{ex.priceXOF}</Text>
                    <Text style={{ color: '#FFF', backgroundColor: CashPlayColors.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontSize: 10, fontWeight: '800' }}>Acheter</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* SELON VOS ACHATS PRÉCÉDENTS */}
        {recommendations.length > 0 && (
          <View style={{ marginBottom: 14 }}>
            <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '900', paddingHorizontal: 16, marginBottom: 8 }}>
              🎯 Selon vos achats précédents
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 10 }}>
              {recommendations.map((rec) => (
                <TouchableOpacity
                  key={`rec-${rec.id}`}
                  style={{ width: 145, backgroundColor: '#121316', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#27272A' }}
                  onPress={() => {
                    mobileApi.recordTrackView(rec.id);
                    onSelectTrack?.({ ...rec, priceXOF: rec.priceNumber });
                  }}
                >
                  <Image source={{ uri: rec.coverUrl }} style={{ width: '100%', height: 105, borderRadius: 10, marginBottom: 8 }} />
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{rec.title}</Text>
                  <TouchableOpacity
                    disabled={!rec.artistId || !onOpenArtist}
                    onPress={() => rec.artistId && onOpenArtist?.(rec.artistId)}
                  >
                    <Text style={{ color: '#A1A1AA', fontSize: 11 }} numberOfLines={1}>{rec.artist}</Text>
                  </TouchableOpacity>
                  <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '800', marginTop: 4 }}>{rec.priceXOF}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* FILTRES PAR GENRE */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 8, marginBottom: 10 }}>
          {MOBILE_GENRES.map((g) => (
            <TouchableOpacity
              key={g}
              onPress={() => setSelectedGenre(g)}
              style={[styles.filterPill, selectedGenre === g && styles.filterPillActive]}
            >
              <Text style={[styles.filterPillText, selectedGenre === g && styles.filterPillTextActive]}>
                {g}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 3. FILTRES RAPIDES */}
        <View style={styles.filtersRow}>
          {[
            { key: 'ALL', label: 'Toute la musique disponible' },
            { key: 'STREAMS', label: '🎧 Les plus écoutées' },
            { key: 'POPULAR', label: '🔥 Top Vente' },
          ].map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setSelectedFilter(f.key as any)}
              style={[
                styles.filterPill,
                selectedFilter === f.key && styles.filterPillActive,
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selectedFilter === f.key && styles.filterPillTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 4. GRILLE DE MUSIQUE 2 COLONNES */}
        {isLoading ? (
          <View style={{ paddingVertical: 48, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={CashPlayColors.primary} />
            <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 10 }}>
              Chargement du catalogue en ligne...
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={{ paddingVertical: 32, paddingHorizontal: 16, alignItems: 'center' }}>
            <Text style={{ color: '#F87171', fontSize: 13, textAlign: 'center', marginBottom: 12 }}>
              {errorMsg}
            </Text>
            <TouchableOpacity
              onPress={() => loadCatalog()}
              style={{
                backgroundColor: CashPlayColors.primary,
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
        <View style={styles.catalogGrid}>
          {filteredTracks.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.trackGridCard}
              activeOpacity={0.85}
              onPress={() => {
                mobileApi.recordTrackView(item.id);
                if (onSelectTrack) {
                  onSelectTrack({
                    ...item,
                    priceXOF: item.priceNumber,
                    daysRemaining: item.days,
                    description: `${item.artist} vous propose "${item.title}". Achetez par Mobile Money pour écouter en illimité.`,
                  });
                } else {
                  handlePlayTrack(item);
                }
              }}
            >
              {/* Pochette pure sans badge J-xx */}
              <View style={styles.coverWrapper}>
                <Image source={{ uri: item.coverUrl }} style={styles.coverImage} />
              </View>

              {/* Titre et Artiste */}
              <View style={styles.trackDetails}>
                <Text style={styles.trackMainTitle} numberOfLines={1}>
                  {item.title}{item.isExplicit ? ' [E]' : ''}
                </Text>
                <TouchableOpacity
                  disabled={!item.artistId || !onOpenArtist}
                  onPress={() => item.artistId && onOpenArtist?.(item.artistId)}
                >
                  <Text style={styles.trackArtistSeparator} numberOfLines={1}>
                    {item.artist}{item.featuringNames ? ` feat. ${item.featuringNames}` : ''}
                  </Text>
                </TouchableOpacity>

                {/* Prix en XOF et Nombre de Ventes (avec badge net et espacé) */}
                <View style={styles.priceAndSalesRow}>
                  <Text style={styles.priceXOFText}>{item.priceXOF}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => handleToggleLike(item.id)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 99,
                        backgroundColor: item.likedByMe ? 'rgba(239, 68, 68, 0.16)' : '#18181B',
                        borderWidth: 1,
                        borderColor: item.likedByMe ? 'rgba(239, 68, 68, 0.45)' : '#27272A',
                      }}
                    >
                      <Text style={{ color: item.likedByMe ? '#EF4444' : '#A1A1AA', fontSize: 12 }}>
                        {item.likedByMe ? '♥' : '♡'}
                      </Text>
                      <Text style={{ color: item.likedByMe ? '#FCA5A5' : '#D4D4D8', fontSize: 11, fontWeight: '700' }}>
                        {item.likeCount ?? 0}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleShareTrack(item)}
                      style={{
                        paddingHorizontal: 7,
                        paddingVertical: 3,
                        borderRadius: 99,
                        backgroundColor: '#18181B',
                        borderWidth: 1,
                        borderColor: '#27272A',
                      }}
                    >
                      <Text style={{ color: '#D4D4D8', fontSize: 11, fontWeight: '700' }}>↗</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={[styles.salesBadge, { marginTop: 4, alignSelf: 'flex-start' }]}>
                  <Text style={styles.salesCountText}>
                    {item.viewCount} vues • {item.streamCount} écoutes • {item.salesCount} {item.salesCount > 1 ? 'achats' : 'achat'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        )}

        {/* Communauté Les CashPlayers en bas de l'accueil (5 messages + Voir plus + Page de la communauté) */}
        {communityPosts.length > 0 && (
          <View style={{ marginHorizontal: 14, marginTop: 22, gap: 10 }}>
            <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '900' }}>
              💬 Communauté « Les CashPlayers »
            </Text>
            {communityPosts.slice(0, communityVisibleCount).map((p) => (
              <View
                key={`home-cp-${p.id}`}
                style={{ backgroundColor: '#121316', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#27272A' }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <TouchableOpacity
                    disabled={!p.author?.artistId || !onOpenArtist}
                    onPress={() => p.author?.artistId && onOpenArtist?.(p.author.artistId)}
                  >
                    <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>{p.author?.name}</Text>
                  </TouchableOpacity>
                  <Text style={{ color: '#6EE7B7', fontSize: 10, fontWeight: '700' }}>
                    • {p.author?.accountTitle || 'Mélomane'} • ⚡ {p.author?.boostScore ?? 0}
                  </Text>
                </View>
                <Text style={{ color: '#D4D4D8', fontSize: 12 }} numberOfLines={3}>
                  {p.content}
                </Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 4 }}>
              {communityVisibleCount < communityPosts.length && (
                <TouchableOpacity
                  style={{ borderWidth: 1, borderColor: '#3F3F46', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}
                  onPress={() => setCommunityVisibleCount((v) => v + 5)}
                >
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>Voir plus</Text>
                </TouchableOpacity>
              )}
              {onNavigateToCashPlayers && (
                <TouchableOpacity
                  style={{ backgroundColor: CashPlayColors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}
                  onPress={onNavigateToCashPlayers}
                >
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>Page de la communauté →</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Playlists et découverte (avant l'espace publicitaire) */}
        <MobilePlaylistsSection authToken={authToken} />

        {/* Encart publicitaire rectangulaire agrandi (2x hauteur) */}
        {activeAd ? (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => activeAd.targetUrl && Linking.openURL(activeAd.targetUrl)}
            style={{ marginHorizontal: 14, marginTop: 20, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#3F3F46', backgroundColor: '#121316' }}
          >
            <Image
              source={{ uri: activeAd.imageUrl }}
              style={{ width: '100%', height: 160 }}
              resizeMode="cover"
            />
          </TouchableOpacity>
        ) : (
          <View style={{ marginHorizontal: 14, marginTop: 20, minHeight: 160, justifyContent: 'center', padding: 20, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#3F3F46', backgroundColor: '#121316', alignItems: 'center' }}>
            <Text style={{ color: '#D4D4D8', fontSize: 15, fontWeight: '800' }}>
              Votre publicité ici
            </Text>
          </View>
        )}

        {/* Pied de page Jodala Industry */}
        <View style={{ marginTop: 20, paddingVertical: 16, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: '#27272A', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: '#A1A1AA', fontSize: 11, fontWeight: '700' }}>
            © Jodala Industry 2026-2027 • Tous droits réservés
          </Text>
          <Text style={{ color: '#71717A', fontSize: 11 }}>
            jodalaindustry@gmail.com • +226 56196345
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070809',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: '#0a0c0e',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerLogoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  logoImageWrapper: {
    width: 46,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#008A3B',
    shadowColor: '#008A3B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
  },
  headerLogoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionCircleButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,138,59,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(0,138,59,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCircleActive: {
    backgroundColor: CashPlayColors.primary,
  },
  actionCircleText: {
    fontSize: 13,
    color: '#FFF',
  },
  searchBarContainer: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#101216',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: '#FFF',
    fontSize: 13,
  },
  clearSearchBtn: {
    padding: 8,
    marginLeft: 6,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 85,
  },
  bannerCarousel: {
    marginTop: 12,
    marginBottom: 14,
  },
  bannerCard: {
    width: width * 0.78,
    backgroundColor: '#12171c',
    borderRadius: 14,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,138,59,0.35)',
    shadowColor: '#008A3B',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  bannerBadgeContainer: {
    backgroundColor: 'rgba(0,138,59,0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,138,59,0.4)',
  },
  bannerBadgeText: {
    color: '#008A3B',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bannerTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  bannerSubtitle: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 3,
  },
  filtersRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterPillActive: {
    backgroundColor: CashPlayColors.primary,
    borderColor: CashPlayColors.primary,
  },
  filterPillText: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#FFF',
  },
  catalogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    justifyContent: 'space-between',
    gap: 12,
  },
  trackGridCard: {
    width: cardWidth,
    backgroundColor: '#0f1115',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 8,
  },
  coverWrapper: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
    backgroundColor: '#1b1e24',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  preOrderCornerBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  preOrderCornerText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '800',
  },
  playOverlayButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  playOverlayIcon: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  trackDetails: {
    padding: 10,
  },
  trackMainTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
  trackArtistSeparator: {
    color: '#9CA3AF',
    fontWeight: '500',
    fontSize: 12,
  },
  priceAndSalesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
    gap: 4,
  },
  priceXOFText: {
    color: '#008A3B',
    fontSize: 12,
    fontWeight: '900',
  },
  salesBadge: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
  },
  salesCountText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '800',
  },
});
