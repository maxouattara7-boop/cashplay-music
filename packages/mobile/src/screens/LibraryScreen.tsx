import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { offlineVault } from '../services/offlineVault.service';
import { mobileAudio } from '../services/audioManager.service';
import { mobileApi } from '../services/api.service';

interface LibraryScreenProps {
  authToken?: string;
}

interface LibraryTrackItem {
  id: string;
  title: string;
  artist: string;
  coverUrl: string;
  audioUrl: string;
  durationSeconds: number;
  priceXOF: number;
  isOfflineSaved: boolean;
  size: string;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return 'En ligne';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({ authToken }) => {
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [tracks, setTracks] = useState<LibraryTrackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadLibrary = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg('');

    try {
      await offlineVault.init();
      const offlineMap = new Map(
        offlineVault.getOfflineTracks().map((item) => [item.trackId, item])
      );

      let merged: LibraryTrackItem[] = [];
      if (authToken) {
        try {
          const { purchases } = await mobileApi.getMyLibrary(authToken);
          merged = (purchases || []).map((p: any) => {
            const t = p.track || {};
            const trackId = t.id || p.trackId;
            const offlineRecord = offlineMap.get(trackId);
            if (offlineRecord) offlineMap.delete(trackId);

            return {
              id: trackId,
              title: t.title || 'Titre acheté',
              artist: t.artist?.stageName || 'Artiste CashPlay',
              coverUrl: t.release?.coverUrl || '',
              audioUrl: t.audioMasterUrl || t.audioPreviewUrl || '',
              durationSeconds: t.durationSeconds || 210,
              priceXOF: p.pricePaid || t.priceXOF || 200,
              isOfflineSaved: Boolean(offlineRecord),
              size: offlineRecord ? formatBytes(offlineRecord.fileSizeBytes) : 'En ligne',
            };
          });
        } catch {
          // Mode hors-ligne : on continue avec les morceaux stockés dans le coffre-fort local
          setErrorMsg('Mode hors-ligne actif : affichage des titres sauvegardés sur votre appareil.');
        }
      }

      for (const off of offlineMap.values()) {
        merged.push({
          id: off.trackId,
          title: off.title,
          artist: off.artistName,
          coverUrl: off.coverUrl || '',
          audioUrl: off.encryptedFilePath,
          durationSeconds: off.durationSeconds,
          priceXOF: off.priceXOF,
          isOfflineSaved: true,
          size: formatBytes(off.fileSizeBytes),
        });
      }

      setTracks(merged);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const displayedTracks = offlineOnly
    ? tracks.filter((t) => t.isOfflineSaved)
    : tracks;

  const handleDownloadOffline = async (track: LibraryTrackItem) => {
    if (!track.audioUrl || downloadingId) return;
    setDownloadingId(track.id);
    setErrorMsg('');
    try {
      await offlineVault.downloadAndEncryptTrack(track.id, track.audioUrl, {
        title: track.title,
        artistName: track.artist,
        durationSeconds: track.durationSeconds,
        priceXOF: track.priceXOF,
        coverUrl: track.coverUrl,
      });
      await loadLibrary();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Échec du téléchargement sécurisé.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRemoveOffline = async (trackId: string) => {
    await offlineVault.removeOfflineTrack(trackId);
    await loadLibrary();
  };

  const handlePlayTrack = async (track: LibraryTrackItem) => {
    if (track.isOfflineSaved) {
      try {
        await offlineVault.loadDecryptedBytesAsync(track.id);
      } catch {
        // Ignore si lecture en mémoire uniquement
      }
    }
    mobileAudio.loadTrack({
      id: track.id,
      title: track.title,
      artistName: track.artist,
      coverUrl: track.coverUrl,
      audioUri: track.isOfflineSaved ? `vault://${track.id}.cpm` : track.audioUrl,
      durationSeconds: track.durationSeconds,
      isPreview: false,
      isOfflineEncrypted: track.isOfflineSaved,
    });
    mobileAudio.play();
    if (authToken) {
      mobileApi.recordStream(track.id, authToken).catch(() => null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes Sons</Text>
        <Text style={styles.subtitle}>
          Bibliothèque d'écoute illimitée • Coffre ({formatBytes(offlineVault.getTotalStorageUsed())})
        </Text>

        {/* Bouton Filtre Mode Hors-ligne */}
        <TouchableOpacity
          style={[styles.offlineFilter, offlineOnly && styles.offlineFilterActive]}
          onPress={() => setOfflineOnly(!offlineOnly)}
        >
          <Text style={[styles.offlineFilterText, offlineOnly && styles.offlineFilterTextActive]}>
            {offlineOnly ? '✓ Mode Hors-Ligne Uniquement' : 'Filtrer par sons téléchargés (Hors-Ligne)'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadLibrary(true)}
            tintColor={CashPlayColors.primary}
          />
        }
      >
        {errorMsg ? (
          <Text style={{ color: '#FBBF24', fontSize: 11, marginBottom: 10 }}>{errorMsg}</Text>
        ) : null}

        {isLoading ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={CashPlayColors.primary} />
          </View>
        ) : displayedTracks.length === 0 ? (
          <View style={{ paddingVertical: 32, alignItems: 'center' }}>
            <Text style={{ color: '#9CA3AF', fontSize: 13, textAlign: 'center' }}>
              {offlineOnly
                ? 'Aucun titre chiffré hors-ligne pour le moment.'
                : 'Aucun titre acheté pour le moment. Explorez le catalogue !'}
            </Text>
          </View>
        ) : (
          displayedTracks.map((item) => (
            <View key={item.id} style={styles.trackCard}>
              <TouchableOpacity style={styles.playIcon} onPress={() => handlePlayTrack(item)}>
                <Text style={styles.playIconText}>▶</Text>
              </TouchableOpacity>

              <View style={styles.trackInfo}>
                <Text style={styles.trackTitle}>{item.title}</Text>
                <Text style={styles.trackArtist}>{item.artist}</Text>
              </View>

              <View style={styles.badgeColumn}>
                {item.isOfflineSaved ? (
                  <TouchableOpacity
                    style={styles.offlineBadge}
                    onLongPress={() => handleRemoveOffline(item.id)}
                  >
                    <Text style={styles.offlineBadgeText}>🔒 Hors-Ligne</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.downloadButton}
                    onPress={() => handleDownloadOffline(item)}
                    disabled={downloadingId === item.id}
                  >
                    <Text style={styles.downloadButtonText}>
                      {downloadingId === item.id ? 'Chiffrement...' : '⬇ Télécharger'}
                    </Text>
                  </TouchableOpacity>
                )}
                <Text style={styles.fileSize}>{item.size}</Text>
              </View>
            </View>
          ))
        )}

        <View style={styles.securityNote}>
          <Text style={styles.securityTitle}>🔒 Protection Anti-Piratage Active</Text>
          <Text style={styles.securityDesc}>
            Vos morceaux téléchargés sont chiffrés et scellés (.cpm) dans le sandbox privé de l'application via expo-file-system & expo-crypto. Aucun fichier MP3 en clair n'est accessible depuis l'extérieur.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CashPlayColors.background,
  },
  header: {
    padding: 16,
    paddingTop: 30,
    borderBottomWidth: 1,
    borderBottomColor: CashPlayColors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: CashPlayColors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: CashPlayColors.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  offlineFilter: {
    backgroundColor: CashPlayColors.surface,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
    alignSelf: 'flex-start',
  },
  offlineFilterActive: {
    borderColor: CashPlayColors.primary,
    backgroundColor: CashPlayColors.primaryDark + '30',
  },
  offlineFilterText: {
    color: CashPlayColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  offlineFilterTextActive: {
    color: CashPlayColors.primary,
  },
  list: {
    padding: 16,
    paddingBottom: 90,
  },
  trackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CashPlayColors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
  },
  playIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playIconText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: CashPlayColors.textPrimary,
  },
  trackArtist: {
    fontSize: 11,
    color: CashPlayColors.textSecondary,
    marginTop: 2,
  },
  badgeColumn: {
    alignItems: 'flex-end',
  },
  offlineBadge: {
    backgroundColor: CashPlayColors.primaryDark + '40',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: CashPlayColors.primary,
  },
  offlineBadgeText: {
    color: CashPlayColors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  downloadButton: {
    backgroundColor: CashPlayColors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  downloadButtonText: {
    color: CashPlayColors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  fileSize: {
    fontSize: 9,
    color: CashPlayColors.textMuted,
    marginTop: 4,
  },
  securityNote: {
    marginTop: 20,
    backgroundColor: CashPlayColors.surfaceLight + '40',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
  },
  securityTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: CashPlayColors.primary,
    marginBottom: 4,
  },
  securityDesc: {
    fontSize: 11,
    color: CashPlayColors.textSecondary,
    lineHeight: 16,
  },
});
