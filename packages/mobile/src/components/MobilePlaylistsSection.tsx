import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi, formatMobileAmount } from '../services/api.service';
import { mobileAudio } from '../services/audioManager.service';

interface MobilePlaylistsSectionProps {
  authToken?: string;
}

export const MobilePlaylistsSection: React.FC<MobilePlaylistsSectionProps> = ({ authToken }) => {
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [currencyCfg, setCurrencyCfg] = useState<any>(null);
  const [selected, setSelected] = useState<any | null>(null);
  const [buying, setBuying] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [plRes, curRes] = await Promise.all([
        mobileApi.getPublicPlaylists(authToken),
        mobileApi.getCurrencyConfig().catch(() => null),
      ]);
      const list = plRes.playlists || [];
      setPlaylists(list);
      if (curRes) setCurrencyCfg(curRes);
      setSelected((prev: any) => (prev ? list.find((p: any) => p.id === prev.id) || prev : null));
    } catch {
      setPlaylists([]);
    }
  }, [authToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (playlists.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Playlists et découverte</Text>
      <Text style={styles.sectionSub}>
        Écoute illimitée 7 jours • Plafonnée à {formatMobileAmount(5000, currencyCfg)}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
        {playlists.map((pl) => (
          <TouchableOpacity
            key={pl.id}
            style={styles.card}
            onPress={() => setSelected(pl)}
            activeOpacity={0.85}
          >
            <Image source={{ uri: pl.coverUrl }} style={styles.cover} />
            <Text style={styles.cardTitle} numberOfLines={1}>
              {pl.title}
            </Text>
            <Text style={styles.cardSub}>
              {pl.tracks?.length || 0} titres • {formatMobileAmount(pl.priceXOF, currencyCfg)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        {selected && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Image source={{ uri: selected.coverUrl }} style={styles.modalCover} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selected.title}</Text>
                  <Text style={styles.modalMeta}>
                    {selected.tracks?.length || 0} titre(s) • 7 jours illimités
                  </Text>
                  <Text style={styles.modalPrice}>
                    {selected.hasActiveAccess
                      ? `Débloquée jusqu'au ${new Date(selected.expiresAt).toLocaleDateString('fr-FR')}`
                      : formatMobileAmount(selected.priceXOF, currencyCfg)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelected(null)}>
                  <Text style={styles.closeTxt}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 280, marginVertical: 10 }}>
                {(selected.tracks || []).map((tr: any, idx: number) => (
                  <View key={tr.id} style={styles.trackRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.trackTitle} numberOfLines={1}>
                        {idx + 1}. {tr.title}
                      </Text>
                      <Text style={styles.trackArtist} numberOfLines={1}>
                        {tr.artistName}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.playChip}
                      onPress={() => {
                        mobileAudio.loadTrack({
                          id: tr.id,
                          title: tr.title,
                          artistName: tr.artistName,
                          coverUrl: tr.coverUrl,
                          audioUri: selected.hasActiveAccess ? tr.audioUrl : tr.audioPreviewUrl,
                          durationSeconds: selected.hasActiveAccess ? tr.durationSeconds : 30,
                          isPreview: !selected.hasActiveAccess,
                        });
                        mobileAudio.play();
                      }}
                    >
                      <Text style={styles.playChipTxt}>
                        {selected.hasActiveAccess ? '▶ Écouter' : '▶ Extrait'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>

              {!selected.hasActiveAccess && (
                <TouchableOpacity
                  style={styles.buyBtn}
                  disabled={buying}
                  onPress={async () => {
                    if (!authToken) {
                      Alert.alert('Connexion requise', 'Connectez-vous pour acheter cette playlist.');
                      return;
                    }
                    setBuying(true);
                    try {
                      await mobileApi.buyPlaylist(authToken, selected.id);
                      Alert.alert('Playlist débloquée !', 'Écoute illimitée activée pendant 7 jours.');
                      await loadData();
                    } catch (err: any) {
                      Alert.alert('Information SasPay', err?.message || 'Paiement en attente.');
                    } finally {
                      setBuying(false);
                    }
                  }}
                >
                  {buying ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.buyBtnTxt}>
                      Acheter (7 jours) — {formatMobileAmount(selected.priceXOF, currencyCfg)}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: 18, paddingHorizontal: 16 },
  sectionTitle: { color: '#FFF', fontSize: 17, fontWeight: '900' },
  sectionSub: { color: '#9CA3AF', fontSize: 11, marginTop: 2 },
  card: {
    width: 145,
    marginRight: 12,
    backgroundColor: '#14161A',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cover: { width: '100%', height: 125, borderRadius: 10, backgroundColor: '#27272A' },
  cardTitle: { color: '#FFF', fontSize: 12, fontWeight: '800', marginTop: 7 },
  cardSub: { color: '#4ADE80', fontSize: 10, fontWeight: '700', marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#14161A',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  modalCover: { width: 64, height: 64, borderRadius: 10 },
  modalTitle: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  modalMeta: { color: '#A1A1AA', fontSize: 11, marginTop: 2 },
  modalPrice: { color: '#4ADE80', fontSize: 13, fontWeight: '800', marginTop: 4 },
  closeTxt: { color: '#A1A1AA', fontSize: 18, fontWeight: '800', padding: 4 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  trackTitle: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  trackArtist: { color: '#A1A1AA', fontSize: 11 },
  playChip: { backgroundColor: 'rgba(0,138,59,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  playChipTxt: { color: '#4ADE80', fontSize: 11, fontWeight: '700' },
  buyBtn: {
    backgroundColor: CashPlayColors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  buyBtnTxt: { color: '#FFF', fontSize: 13, fontWeight: '800' },
});
