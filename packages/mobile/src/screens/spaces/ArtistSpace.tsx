import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { CashPlayColors } from '../../theme/colors';
import { mobileApi } from '../../services/api.service';
import { MobilePayoutModal } from '../../components/MobilePayoutModal';
import type { UserAuthData } from '../AuthScreen';

interface ArtistSpaceProps {
  user: UserAuthData;
  onLogout?: () => void;
}

interface AlbumTrackDraft {
  title: string;
  priceXOF: string;
  audioUrl: string;
}

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600';
const DEFAULT_AUDIO =
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

const ARTIST_STATUS_BADGE: Record<string, { label: string; color: string }> = {
  PENDING_REVIEW: { label: 'En attente de validation', color: '#F59E0B' },
  APPROVED: { label: 'En ligne', color: '#10B981' },
  REJECTED: { label: 'Refusé', color: '#EF4444' },
  SUSPENDED: { label: 'Hors ligne', color: '#F97316' },
};

export const ArtistSpace: React.FC<ArtistSpaceProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    totalTracks: 0,
    totalSales: 0,
    totalPayments: 0,
    totalGrossXOF: 0,
    withdrawableXOF: 0,
  });
  const [tracks, setTracks] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Modal Ajout d'un Son ou d'un Album avec Pochette
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'ALBUM'>('SINGLE');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [genre, setGenre] = useState('Afrobeats');
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [singlePriceXOF, setSinglePriceXOF] = useState('500');
  const [singleAudioUrl, setSingleAudioUrl] = useState(DEFAULT_AUDIO);
  const [albumTracks, setAlbumTracks] = useState<AlbumTrackDraft[]>([
    { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO },
  ]);
  const [publishing, setPublishing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, payoutRes] = await Promise.all([
        mobileApi.getArtistDashboard(user.token),
        mobileApi.getMyPayouts(user.token).catch(() => ({ payouts: [] })),
      ]);
      setProfile(dash.profile);
      setStats(
        dash.stats || {
          totalTracks: 0,
          totalSales: 0,
          totalPayments: 0,
          totalGrossXOF: 0,
          withdrawableXOF: 0,
        }
      );
      setTracks(dash.tracks || []);
      setPayouts(payoutRes.payouts || []);
    } catch (e: any) {
      Alert.alert('Erreur Espace Artiste', e?.message || 'Impossible de charger vos sons.');
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePublish = async () => {
    if (!releaseTitle.trim()) {
      Alert.alert(
        'Titre requis',
        releaseType === 'ALBUM'
          ? "Saisissez le titre de l'album."
          : 'Saisissez le titre du son.'
      );
      return;
    }
    if (!coverUrl.trim()) {
      Alert.alert('Pochette requise', 'Indiquez le lien image de la pochette.');
      return;
    }

    const items =
      releaseType === 'SINGLE'
        ? [
            {
              title: releaseTitle.trim(),
              priceXOF: Math.max(100, Number(singlePriceXOF) || 500),
              audioUrl: singleAudioUrl.trim() || DEFAULT_AUDIO,
            },
          ]
        : albumTracks
            .filter((t) => t.title.trim().length > 0)
            .map((t) => ({
              title: t.title.trim(),
              priceXOF: Math.max(100, Number(t.priceXOF) || 500),
              audioUrl: t.audioUrl.trim() || DEFAULT_AUDIO,
            }));

    if (items.length === 0) {
      Alert.alert('Morceau requis', "Ajoutez au moins un son dans l'album.");
      return;
    }

    setPublishing(true);
    try {
      const { release } = await mobileApi.createRelease(user.token, {
        title: releaseTitle.trim(),
        type: releaseType,
        genre: genre.trim() || 'Afrobeats',
        coverUrl: coverUrl.trim(),
        isGlobalDistribution: false,
      });

      for (let i = 0; i < items.length; i++) {
        await mobileApi.createTrack(user.token, {
          releaseId: release.id,
          title: items[i].title,
          durationSeconds: 200,
          trackNumber: i + 1,
          priceXOF: items[i].priceXOF,
          audioMasterUrl: items[i].audioUrl,
          audioPreviewUrl: items[i].audioUrl,
        });
      }

      setShowPublishModal(false);
      setReleaseTitle('');
      setAlbumTracks([{ title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO }]);
      Alert.alert('Ajouté avec succès', 'Votre création est maintenant visible dans votre espace.');
      loadData();
    } catch (e: any) {
      Alert.alert('Échec de publication', e?.message || 'Erreur lors de la mise en ligne.');
    } finally {
      setPublishing(false);
    }
  };

  const totalPayments = stats.totalPayments ?? stats.totalSales ?? 0;
  const totalGrossXOF =
    stats.totalGrossXOF ??
    tracks.reduce((sum, t) => sum + (t.saleCount || 0) * (t.priceXOF || 0), 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* En-tête strictement Artiste */}
      <View style={styles.heroCard}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>ESPACE PERSONNEL ARTISTE</Text>
        </View>
        <Text style={styles.stageName}>{profile?.stageName || user.name}</Text>
        <Text style={styles.subTitle}>
          Vos sons en ligne, paiements reçus et demandes de retrait
        </Text>

        <View style={styles.walletCard}>
          <View>
            <Text style={styles.walletLabel}>Solde disponible pour retrait</Text>
            <Text style={styles.walletAmount}>
              {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} FCFA
            </Text>
            <Text style={styles.grossSub}>
              Montant total généré : {totalGrossXOF.toLocaleString('fr-FR')} FCFA
            </Text>
          </View>
          <TouchableOpacity
            style={styles.withdrawBtn}
            onPress={() => setShowPayoutModal(true)}
          >
            <Text style={styles.withdrawBtnText}>Retirer</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{tracks.length}</Text>
            <Text style={styles.kpiLbl}>Sons en ligne</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{totalPayments}</Text>
            <Text style={styles.kpiLbl}>Paiements reçus</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{totalGrossXOF.toLocaleString('fr-FR')} F</Text>
            <Text style={styles.kpiLbl}>Total ventes</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.publishCta}
        onPress={() => setShowPublishModal(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.publishCtaText}>+ Ajouter un Album ou un Son avec pochette</Text>
      </TouchableOpacity>

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      {/* Uniquement les sons mis en ligne par cet artiste */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Mes Sons & Albums ({tracks.length})</Text>
        {tracks.length === 0 ? (
          <Text style={styles.emptyText}>
            Vous n’avez pas encore ajouté de son. Appuyez sur « + Ajouter un Album ou un Son ».
          </Text>
        ) : (
          tracks.map((track) => {
            const payments = track.paymentsCount ?? track.saleCount ?? 0;
            const totalAmount = track.grossRevenueXOF ?? payments * (track.priceXOF || 0);
            const netAmount = track.artistNetRevenueXOF ?? Math.floor(totalAmount * 0.8);
            const badge =
              ARTIST_STATUS_BADGE[track.release?.status || 'APPROVED'] ||
              ARTIST_STATUS_BADGE.APPROVED;

            return (
              <View key={track.id} style={styles.trackRow}>
                <Image
                  source={{ uri: track.release?.coverUrl || DEFAULT_COVER }}
                  style={styles.coverThumb}
                />
                <View style={styles.trackInfo}>
                  <Text style={styles.releaseTitle}>{track.title}</Text>
                  <Text style={styles.releaseMeta}>
                    {track.release?.title ? `${track.release.title} • ` : ''}
                    {track.release?.type || 'SINGLE'} • {track.priceXOF} F
                  </Text>
                  <View style={styles.statsInline}>
                    <Text style={styles.paymentCountText}>
                      {payments} paiement{payments > 1 ? 's' : ''}
                    </Text>
                    <Text style={styles.amountText}>
                      Total : {totalAmount.toLocaleString('fr-FR')} F (Net {netAmount.toLocaleString('fr-FR')} F)
                    </Text>
                  </View>
                </View>
                <View style={[styles.statusPill, { borderColor: badge.color }]}>
                  <Text style={[styles.statusPillText, { color: badge.color }]}>
                    {badge.label}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Historique des retraits */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Mes demandes de retrait</Text>
        {payouts.length === 0 ? (
          <Text style={styles.emptyText}>Aucun retrait demandé pour le moment.</Text>
        ) : (
          payouts.slice(0, 5).map((p) => (
            <View key={p.id} style={styles.payoutRow}>
              <Text style={styles.payoutAmount}>
                {Number(p.amountXOF).toLocaleString('fr-FR')} FCFA
              </Text>
              <Text style={styles.payoutMeta}>
                {p.paymentMethod} • {p.status}
              </Text>
            </View>
          ))
        )}
      </View>

      {onLogout && (
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      )}

      <MobilePayoutModal
        visible={showPayoutModal}
        maxWithdrawableXOF={stats.withdrawableXOF || 0}
        defaultPhone={user.identifier.includes('@') ? '' : user.identifier}
        onClose={() => setShowPayoutModal(false)}
        onSubmit={async (payload) => {
          await mobileApi.requestPayout(user.token, payload);
          Alert.alert('Demande envoyée', 'Votre demande de retrait Mobile Money a été enregistrée.');
          loadData();
        }}
      />

      {/* Modal Ajouter un Album ou un Son */}
      <Modal
        visible={showPublishModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Ajouter un Album ou un Son</Text>

              <View style={styles.typeRow}>
                <TouchableOpacity
                  style={[styles.typeChip, releaseType === 'SINGLE' && styles.typeChipActive]}
                  onPress={() => setReleaseType('SINGLE')}
                >
                  <Text style={styles.typeChipText}>Un Son (Single)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeChip, releaseType === 'ALBUM' && styles.typeChipActive]}
                  onPress={() => setReleaseType('ALBUM')}
                >
                  <Text style={styles.typeChipText}>Un Album</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder={releaseType === 'ALBUM' ? "Titre de l'album" : 'Titre du son'}
                placeholderTextColor="#6B7280"
                value={releaseTitle}
                onChangeText={setReleaseTitle}
              />
              <TextInput
                style={styles.input}
                placeholder="Genre (Afrobeats, Rap, Coupé-Décalé...)"
                placeholderTextColor="#6B7280"
                value={genre}
                onChangeText={setGenre}
              />

              {/* Aperçu Pochette */}
              <View style={styles.coverRow}>
                <Image
                  source={{ uri: coverUrl || DEFAULT_COVER }}
                  style={styles.coverPreview}
                />
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Lien image de la pochette (HTTPS)"
                  placeholderTextColor="#6B7280"
                  autoCapitalize="none"
                  value={coverUrl}
                  onChangeText={setCoverUrl}
                />
              </View>

              {releaseType === 'SINGLE' ? (
                <>
                  <TextInput
                    style={styles.input}
                    placeholder="Prix du son en FCFA (ex: 500)"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={singlePriceXOF}
                    onChangeText={setSinglePriceXOF}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Lien fichier audio MP3 (HTTPS)"
                    placeholderTextColor="#6B7280"
                    autoCapitalize="none"
                    value={singleAudioUrl}
                    onChangeText={setSingleAudioUrl}
                  />
                </>
              ) : (
                <View style={styles.albumBox}>
                  <View style={styles.albumHeader}>
                    <Text style={styles.albumLabel}>
                      Morceaux de l’album ({albumTracks.length})
                    </Text>
                    <TouchableOpacity
                      style={styles.addTrackChip}
                      onPress={() =>
                        setAlbumTracks((prev) => [
                          ...prev,
                          { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO },
                        ])
                      }
                    >
                      <Text style={styles.addTrackChipText}>+ Ajouter un morceau</Text>
                    </TouchableOpacity>
                  </View>

                  {albumTracks.map((tr, idx) => (
                    <View key={idx} style={styles.albumTrackDraft}>
                      <Text style={styles.draftNum}>Piste #{idx + 1}</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Titre du morceau"
                        placeholderTextColor="#6B7280"
                        value={tr.title}
                        onChangeText={(val) =>
                          setAlbumTracks((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                          )
                        }
                      />
                      <View style={styles.row2}>
                        <TextInput
                          style={[styles.input, { width: 96 }]}
                          placeholder="Prix F"
                          placeholderTextColor="#6B7280"
                          keyboardType="numeric"
                          value={tr.priceXOF}
                          onChangeText={(val) =>
                            setAlbumTracks((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, priceXOF: val } : item))
                            )
                          }
                        />
                        <TextInput
                          style={[styles.input, { flex: 1 }]}
                          placeholder="Lien audio MP3"
                          placeholderTextColor="#6B7280"
                          autoCapitalize="none"
                          value={tr.audioUrl}
                          onChangeText={(val) =>
                            setAlbumTracks((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, audioUrl: val } : item))
                            )
                          }
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowPublishModal(false)}
                  disabled={publishing}
                >
                  <Text style={styles.cancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handlePublish}
                  disabled={publishing}
                >
                  {publishing ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.submitText}>Mettre en ligne</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 14 },
  heroCard: {
    backgroundColor: '#111612',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.38)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  badgeText: { color: '#FCD34D', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  stageName: { color: '#FFF', fontSize: 22, fontWeight: '900' },
  subTitle: { color: '#9CA3AF', fontSize: 12, marginTop: 2, marginBottom: 14 },
  walletCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0A0D0B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.45)',
    marginBottom: 12,
  },
  walletLabel: { color: '#A1A1AA', fontSize: 11 },
  walletAmount: { color: '#FFF', fontSize: 22, fontWeight: '900', marginTop: 2 },
  grossSub: { color: '#6EE7B7', fontSize: 11, marginTop: 2, fontWeight: '600' },
  withdrawBtn: {
    backgroundColor: CashPlayColors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  withdrawBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#0B0C0E',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  kpiVal: { color: '#FFF', fontSize: 15, fontWeight: '900' },
  kpiLbl: { color: '#9CA3AF', fontSize: 10, marginTop: 2 },
  publishCta: {
    backgroundColor: '#F59E0B',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  publishCtaText: { color: '#09090B', fontSize: 14, fontWeight: '900' },
  sectionCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  emptyText: { color: '#71717A', fontSize: 13 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0C0E',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  coverThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#18181B',
  },
  trackInfo: { flex: 1 },
  releaseTitle: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  releaseMeta: { color: '#A1A1AA', fontSize: 11, marginTop: 2 },
  statsInline: { marginTop: 4, gap: 2 },
  paymentCountText: { color: '#FBBF24', fontSize: 11, fontWeight: '700' },
  amountText: { color: '#34D399', fontSize: 11, fontWeight: '800' },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  payoutAmount: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  payoutMeta: { color: '#9CA3AF', fontSize: 12 },
  logoutBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#F87171', fontSize: 14, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  modalTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', marginBottom: 12 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#18181B',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  typeChipActive: { borderColor: '#F59E0B', backgroundColor: 'rgba(245, 158, 11, 0.16)' },
  typeChipText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  coverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  coverPreview: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  input: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: '#FFF',
    fontSize: 13,
    marginBottom: 10,
  },
  albumBox: {
    gap: 8,
    marginBottom: 8,
  },
  albumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  albumLabel: { color: '#D4D4D8', fontSize: 12, fontWeight: '700' },
  addTrackChip: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addTrackChipText: { color: '#FCD34D', fontSize: 11, fontWeight: '800' },
  albumTrackDraft: {
    backgroundColor: '#0C0D10',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  draftNum: { color: '#9CA3AF', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  row2: { flexDirection: 'row', gap: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#18181B',
    alignItems: 'center',
  },
  cancelText: { color: '#D4D4D8', fontWeight: '700' },
  submitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
  },
  submitText: { color: '#FFF', fontWeight: '800' },
});
