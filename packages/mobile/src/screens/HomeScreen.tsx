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
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileAudio } from '../services/audioManager.service';
import { mobileApi } from '../services/api.service';

const { width } = Dimensions.get('window');
const cardWidth = (width - 40) / 2;

interface HomeScreenProps {
  onOpenDrawer: () => void;
  onNavigateToLibrary: () => void;
  onNavigateToProfile: () => void;
  onSelectTrack?: (track: any) => void;
}

interface CatalogTrackCard {
  id: string;
  title: string;
  artist: string;
  priceXOF: string;
  priceNumber: number;
  salesCount: number;
  coverUrl: string;
  audioUri: string;
  isPreOrder: boolean;
  days?: number;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenDrawer,
  onNavigateToLibrary,
  onNavigateToProfile,
  onSelectTrack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'PREORDERS' | 'POPULAR'>('ALL');
  const [catalogTracks, setCatalogTracks] = useState<CatalogTrackCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCatalog = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg('');

    try {
      const { tracks } = await mobileApi.getTracks();
      const mapped: CatalogTrackCard[] = (tracks || []).map((t: any) => {
        const officialDate = t.release?.officialReleaseDate
          ? new Date(t.release.officialReleaseDate)
          : null;
        const days = officialDate
          ? Math.max(1, Math.ceil((officialDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
          : 7;

        return {
          id: t.id,
          title: t.title,
          artist: t.artist?.stageName || t.release?.label?.labelName || 'Artiste CashPlay',
          priceXOF: `${t.priceXOF} XOF`,
          priceNumber: Number(t.priceXOF) || 200,
          salesCount: t.saleCount ?? 0,
          coverUrl:
            t.release?.coverUrl ||
            'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
          audioUri: t.audioPreviewUrl,
          isPreOrder: Boolean(t.isPreOrder || t.release?.isPreOrder),
          days,
        };
      });
      setCatalogTracks(mapped);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Impossible de contacter le serveur CashPlay.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const featuredBanners = [
    {
      id: 'banner-1',
      badge: 'PRÉVENTES J-14',
      title: 'Soutenez vos artistes avant la sortie',
      subtitle: 'Paiement Mobile Money Orange, Moov & Wave',
      bgGradient: ['#006B2E', '#0a0c0e'],
    },
    {
      id: 'banner-2',
      badge: '80% AYANTS DROIT',
      title: 'La musique prend de la valeur.',
      subtitle: 'Écoute sécurisée & coffre hors-ligne chiffré',
      bgGradient: ['#1e3a8a', '#0a0c0e'],
    },
  ];

  const filteredTracks = catalogTracks.filter((track) => {
    if (selectedFilter === 'PREORDERS' && !track.isPreOrder) return false;
    if (selectedFilter === 'POPULAR' && track.salesCount < 100) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return track.title.toLowerCase().includes(q) || track.artist.toLowerCase().includes(q);
    }
    return true;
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

  return (
    <View style={styles.container}>
      {/* 1. HEADER SUPÉRIEUR ÉLÉGANT (Logo Officiel CashPlay cliquable ouvrant le menu) */}
      <View style={styles.topHeader}>
        {/* Logo Officiel CashPlay qui remplace CashPlay MUSIC et les 3 tirets (clic pour ouvrir le menu) */}
        <TouchableOpacity
          style={styles.headerLogoButton}
          onPress={onOpenDrawer}
          activeOpacity={0.8}
          accessibilityLabel="Ouvrir le menu CashPlay"
        >
          <View style={styles.logoImageWrapper}>
            <Image
              source={require('../../assets/cashplay-logo.jpg')}
              style={styles.headerLogoImage}
            />
          </View>
        </TouchableOpacity>

        {/* Actions circulaires à droite (comme sur Empire Afrique) */}
        <View style={styles.headerRightActions}>
          {/* Lecteur Rapide */}
          <TouchableOpacity
            style={styles.actionCircleButton}
            onPress={onNavigateToLibrary}
            activeOpacity={0.7}
            accessibilityLabel="Mon Lecteur Hors-Ligne"
          >
            <Text style={styles.actionCircleText}>▶</Text>
          </TouchableOpacity>

          {/* Mes Achats / Cloud */}
          <TouchableOpacity
            style={styles.actionCircleButton}
            onPress={onNavigateToLibrary}
            activeOpacity={0.7}
            accessibilityLabel="Mes Achats"
          >
            <Text style={styles.actionCircleText}>☁️</Text>
          </TouchableOpacity>

          {/* Recherche */}
          <TouchableOpacity
            style={[styles.actionCircleButton, showSearch && styles.actionCircleActive]}
            onPress={() => setShowSearch(!showSearch)}
            activeOpacity={0.7}
            accessibilityLabel="Rechercher"
          >
            <Text style={styles.actionCircleText}>🔍</Text>
          </TouchableOpacity>
        </View>
      </View>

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
        {/* 2. CARROUSEL HORIZONTAL DES BANNIÈRES (Événements & Sorties Exclusives) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bannerCarousel}
          contentContainerStyle={{ paddingHorizontal: 14 }}
        >
          {featuredBanners.map((banner) => (
            <View key={banner.id} style={styles.bannerCard}>
              <View style={styles.bannerBadgeContainer}>
                <Text style={styles.bannerBadgeText}>{banner.badge}</Text>
              </View>
              <Text style={styles.bannerTitle}>{banner.title}</Text>
              <Text style={styles.bannerSubtitle}>{banner.subtitle}</Text>
            </View>
          ))}
        </ScrollView>

        {/* 3. FILTRES RAPIDES */}
        <View style={styles.filtersRow}>
          {[
            { key: 'ALL', label: 'Toutes les Musiques' },
            { key: 'PREORDERS', label: '✨ Préventes Exclusives' },
            { key: 'POPULAR', label: '🔥 Top Ventes' },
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
                if (onSelectTrack) {
                  onSelectTrack({
                    ...item,
                    priceXOF: item.priceNumber,
                    daysRemaining: item.days,
                    description: `${item.artist} vous propose cette œuvre exclusive intitulée "${item.title}". Achetez directement par Mobile Money pour soutenir l'artiste.`,
                  });
                } else {
                  handlePlayTrack(item);
                }
              }}
            >
              {/* Pochette pure sans bouton Play */}
              <View style={styles.coverWrapper}>
                <Image source={{ uri: item.coverUrl }} style={styles.coverImage} />

                {/* Badge Prévente si applicable */}
                {item.isPreOrder && (
                  <View style={styles.preOrderCornerBadge}>
                    <Text style={styles.preOrderCornerText}>J - {item.days}j</Text>
                  </View>
                )}
              </View>

              {/* Titre et Artiste (comme '15.01 - Moms Loup') */}
              <View style={styles.trackDetails}>
                <Text style={styles.trackMainTitle} numberOfLines={1}>
                  {item.title} <Text style={styles.trackArtistSeparator}>- {item.artist}</Text>
                </Text>

                {/* Prix en XOF et Nombre de Ventes (avec badge net et espacé) */}
                <View style={styles.priceAndSalesRow}>
                  <Text style={styles.priceXOFText}>{item.priceXOF}</Text>
                  <View style={styles.salesBadge}>
                    <Text style={styles.salesCountText}>
                      {item.salesCount} {item.salesCount > 1 ? 'ventes' : 'vente'}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        )}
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
