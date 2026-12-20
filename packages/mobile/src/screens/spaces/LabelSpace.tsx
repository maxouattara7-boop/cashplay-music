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
import { MobileAdCampaignsSection } from '../../components/MobileAdCampaignsSection';
import { MobileChangePasswordButton } from '../../components/MobileChangePasswordModal';
import { MobileSuggestionsButton } from '../../components/MobileSuggestionsButton';
import { OFFICIAL_GENRES } from '../../constants/music';
import { pickAndUploadAudioFile } from '../../utils/audioPicker';
import type { UserAuthData } from '../AuthScreen';

interface LabelSpaceProps {
  user: UserAuthData;
  onLogout?: () => void;
}

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600';
const DEFAULT_AUDIO =
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

export const LabelSpace: React.FC<LabelSpaceProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    rosterCount: 0,
    releasesCount: 0,
    totalSales: 0,
    totalViews: 0,
    totalStreams: 0,
    salesRevenueXOF: 0,
    playlistRevenueXOF: 0,
    totalGeneratedXOF: 0,
    withdrawableXOF: 0,
  });
  const [catalogue, setCatalogue] = useState<any[]>([]);
  const [releases, setReleases] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Modal ajout d'artiste au Catalogue
  const [showAddArtist, setShowAddArtist] = useState(false);
  const [artistStageName, setArtistStageName] = useState('');
  const [artistEmail, setArtistEmail] = useState('');
  const [artistPassword, setArtistPassword] = useState('');
  const [artistSplitPct, setArtistSplitPct] = useState('70');
  const [savingArtist, setSavingArtist] = useState(false);

  // Modal publication projet pour le Label
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [selectedArtistId, setSelectedArtistId] = useState('');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [genre, setGenre] = useState<string>(OFFICIAL_GENRES[0]);
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [trackPrice, setTrackPrice] = useState('500');
  const [audioUrl, setAudioUrl] = useState(DEFAULT_AUDIO);
  const [audioFileName, setAudioFileName] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [featuringNames, setFeaturingNames] = useState('');
  const [isExplicit, setIsExplicit] = useState(false);
  const [isGlobalDistribution, setIsGlobalDistribution] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadLabel = useCallback(async () => {
    setLoading(true);
    try {
      const data = await mobileApi.getLabelDashboard(user.token);
      setProfile(data.profile);
      setStats(
        data.stats || {
          rosterCount: 0,
          releasesCount: 0,
          totalSales: 0,
          totalViews: 0,
          totalStreams: 0,
          salesRevenueXOF: 0,
          playlistRevenueXOF: 0,
          totalGeneratedXOF: 0,
          withdrawableXOF: 0,
        }
      );
      setCatalogue(data.roster || []);
      if (data.roster?.length > 0 && !selectedArtistId) {
        setSelectedArtistId(data.roster[0].artist?.id || '');
      }
      setReleases(data.releases || []);
      setPayouts(data.payouts || []);
    } catch (e: any) {
      Alert.alert('Erreur Espace Label', e?.message || 'Impossible de charger le tableau Label.');
    } finally {
      setLoading(false);
    }
  }, [user.token, selectedArtistId]);

  useEffect(() => {
    loadLabel();
  }, [loadLabel]);

  const isSubscriptionValid = Boolean(
    profile?.isSubscriptionActive &&
      (!profile?.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt) > new Date())
  );

  const handleActivateSubscription = async () => {
    try {
      await mobileApi.activateLabelSubscription(user.token, 'ORANGE_BURKINA', user.identifier);
      Alert.alert('Abonnement activé', 'Votre licence annuelle Label (15 000 FCFA) est active.');
      loadLabel();
    } catch (e: any) {
      Alert.alert('Erreur paiement', e?.message || "Impossible d'activer l'abonnement.");
    }
  };

  const handleAddCatalogueArtist = async () => {
    if (!artistStageName.trim()) {
      Alert.alert('Nom requis', 'Saisissez le nom de scène de l’artiste.');
      return;
    }
    setSavingArtist(true);
    try {
      await mobileApi.addLabelRosterArtist(user.token, {
        stageName: artistStageName.trim(),
        identifier: artistEmail.trim() || undefined,
        password: artistPassword.trim() || undefined,
        artistSplitPct: Number(artistSplitPct) || 70,
      });
      setShowAddArtist(false);
      setArtistStageName('');
      setArtistEmail('');
      setArtistPassword('');
      loadLabel();
    } catch (e: any) {
      Alert.alert('Erreur Catalogue', e?.message || "Impossible d'ajouter cet artiste.");
    } finally {
      setSavingArtist(false);
    }
  };

  const handlePublishLabelRelease = async () => {
    if (!releaseTitle.trim()) {
      Alert.alert('Titre requis', 'Saisissez le titre du projet.');
      return;
    }
    setPublishing(true);
    try {
      const { release } = await mobileApi.createRelease(user.token, {
        title: releaseTitle.trim(),
        type: releaseType,
        genre,
        coverUrl: coverUrl.trim() || DEFAULT_COVER,
        artistId: selectedArtistId || undefined,
        isGlobalDistribution,
      });

      await mobileApi.createTrack(user.token, {
        releaseId: release.id,
        artistId: selectedArtistId || undefined,
        title: releaseTitle.trim(),
        durationSeconds: 195,
        trackNumber: 1,
        priceXOF: Math.max(100, Number(trackPrice) || 500),
        isExplicit,
        featuringNames: featuringNames.trim() || undefined,
        audioMasterUrl: audioUrl.trim() || DEFAULT_AUDIO,
        audioPreviewUrl: audioUrl.trim() || DEFAULT_AUDIO,
      });

      setShowPublishModal(false);
      setReleaseTitle('');
      setFeaturingNames('');
      setIsExplicit(false);
      Alert.alert('Projet soumis', 'Votre projet a été envoyé à la modération.');
      loadLabel();
    } catch (e: any) {
      Alert.alert('Échec de publication', e?.message || 'Erreur lors de la création.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>DIRECTION LABEL &amp; CATALOGUE</Text>
        </View>
        <Text style={styles.labelName}>{profile?.labelName || user.name}</Text>

        <View style={styles.subBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subTitle}>
              {isSubscriptionValid ? 'Licence Label Active' : 'Abonnement Annuel Label (15 000 F)'}
            </Text>
            <Text style={styles.subMeta}>
              {isSubscriptionValid
                ? 'Gestion de votre catalogue & publication de projets'
                : 'Abonnement requis pour créer des artistes ou publier'}
            </Text>
          </View>
          {!isSubscriptionValid && (
            <TouchableOpacity style={styles.activateBtn} onPress={handleActivateSubscription}>
              <Text style={styles.activateText}>Activer</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.walletCard}>
          <View style={styles.walletTopRow}>
            <View>
              <Text style={styles.walletLabel}>Solde Label (Total généré)</Text>
              <Text style={styles.walletAmount}>
                {(
                  stats.totalGeneratedXOF ??
                  (stats.salesRevenueXOF || 0) + (stats.playlistRevenueXOF || 0)
                ).toLocaleString('fr-FR')}{' '}
                FCFA
              </Text>
              <Text style={styles.grossSub}>
                Retirable : {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} FCFA
              </Text>
            </View>
            <TouchableOpacity style={styles.withdrawBtn} onPress={() => setShowPayoutModal(true)}>
              <Text style={styles.withdrawBtnText}>Retirer</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.subAccountsRow}>
            <View style={styles.subAccountBox}>
              <Text style={styles.subAccountLabel}>Ventes</Text>
              <Text style={styles.subAccountVal}>
                {(stats.salesRevenueXOF || 0).toLocaleString('fr-FR')} FCFA
              </Text>
            </View>
            <View style={styles.subAccountBox}>
              <Text style={styles.subAccountLabel}>Playlists</Text>
              <Text style={[styles.subAccountVal, { color: CashPlayColors.primary }]}>
                {(stats.playlistRevenueXOF || 0).toLocaleString('fr-FR')} FCFA
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.rosterCount}</Text>
            <Text style={styles.kpiLbl}>Artistes</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.totalSales}</Text>
            <Text style={styles.kpiLbl}>Ventes</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.totalViews ?? 0}</Text>
            <Text style={styles.kpiLbl}>Vues</Text>
          </View>
        </View>
      </View>

      {isSubscriptionValid && (
        <TouchableOpacity
          style={styles.publishBtn}
          onPress={() => setShowPublishModal(true)}
        >
          <Text style={styles.publishBtnText}>+ Publier un projet du Label</Text>
        </TouchableOpacity>
      )}

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      {/* Catalogue & Parts */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Catalogue &amp; Parts</Text>
          {isSubscriptionValid && (
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddArtist(true)}>
              <Text style={styles.addBtnText}>+ Artiste</Text>
            </TouchableOpacity>
          )}
        </View>

        {catalogue.length === 0 ? (
          <Text style={styles.emptyText}>Aucun artiste dans votre catalogue pour le moment.</Text>
        ) : (
          catalogue.map((rel) => (
            <View key={rel.id} style={styles.rosterRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rosterArtist}>{rel.artist?.stageName || 'Artiste'}</Text>
                <Text style={styles.rosterSplit}>
                  Part Artiste {rel.artistSplitPct}% • Part Label {rel.labelSplitPct}%
                </Text>
              </View>
              <Text style={{ color: '#9CA3AF', fontSize: 10 }}>Part verrouillée</Text>
            </View>
          ))
        )}
      </View>

      {/* Sorties du Label */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Projets du Label ({releases.length})</Text>
        {releases.length === 0 ? (
          <Text style={styles.emptyText}>Aucune sortie enregistrée sous ce label.</Text>
        ) : (
          releases.slice(0, 8).map((r) => (
            <View key={r.id} style={styles.releaseRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.releaseTitle}>{r.title}</Text>
                <Text style={styles.releaseStatus}>
                  {r.artist?.stageName || profile?.labelName} • {r.viewCount ?? 0} vues
                </Text>
              </View>
              <Text style={styles.releaseStatus}>{r.status || 'PENDING_REVIEW'}</Text>
            </View>
          ))
        )}
      </View>

      {payouts.length > 0 && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Derniers retraits Label</Text>
          {payouts.slice(0, 4).map((p) => (
            <View key={p.id} style={styles.releaseRow}>
              <Text style={styles.releaseTitle}>
                {Number(p.amountXOF).toLocaleString('fr-FR')} FCFA
              </Text>
              <Text style={styles.releaseStatus}>{p.status}</Text>
            </View>
          ))}
        </View>
      )}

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
          Alert.alert('Retrait demandé', 'Votre demande de retrait Label a été enregistrée.');
          loadLabel();
        }}
      />

      {/* Modal Ajout Artiste */}
      <Modal
        visible={showAddArtist}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddArtist(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ajouter un Artiste au Catalogue</Text>
            <Text style={styles.warningNote}>
              La part choisie ici est définitive après création.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Nom de scène de l'artiste"
              placeholderTextColor="#6B7280"
              value={artistStageName}
              onChangeText={setArtistStageName}
            />
            <TextInput
              style={styles.input}
              placeholder="Email ou Téléphone du compte artiste"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              value={artistEmail}
              onChangeText={setArtistEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Mot de passe du compte artiste (min. 6 car.)"
              placeholderTextColor="#6B7280"
              secureTextEntry
              value={artistPassword}
              onChangeText={setArtistPassword}
            />
            <TextInput
              style={styles.input}
              placeholder="Part artiste % (ex: 70)"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              value={artistSplitPct}
              onChangeText={setArtistSplitPct}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowAddArtist(false)}
                disabled={savingArtist}
              >
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleAddCatalogueArtist}
                disabled={savingArtist}
              >
                {savingArtist ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.submitText}>Ajouter</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Publication Projet Label */}
      <Modal
        visible={showPublishModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Publier un Projet du Label</Text>

              <Text style={styles.fieldLabel}>Artiste du Catalogue</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {catalogue.map((rel) => (
                    <TouchableOpacity
                      key={rel.id}
                      style={[
                        styles.chip,
                        selectedArtistId === rel.artist?.id && styles.chipActive,
                      ]}
                      onPress={() => setSelectedArtistId(rel.artist?.id || '')}
                    >
                      <Text style={styles.chipText}>{rel.artist?.stageName}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.typeRow}>
                {(['SINGLE', 'EP', 'ALBUM'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typeChip, releaseType === t && styles.typeChipActive]}
                    onPress={() => setReleaseType(t)}
                  >
                    <Text style={styles.typeChipText}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Titre du projet"
                placeholderTextColor="#6B7280"
                value={releaseTitle}
                onChangeText={setReleaseTitle}
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {OFFICIAL_GENRES.map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.chip, genre === g && styles.chipActive]}
                      onPress={() => setGenre(g)}
                    >
                      <Text style={styles.chipText}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.coverRow}>
                <Image source={{ uri: coverUrl }} style={styles.coverPreview} />
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="URL Pochette (1250×1250)"
                  placeholderTextColor="#6B7280"
                  autoCapitalize="none"
                  value={coverUrl}
                  onChangeText={setCoverUrl}
                />
              </View>

              <TextInput
                style={styles.input}
                placeholder="Featuring (optionnel)"
                placeholderTextColor="#6B7280"
                value={featuringNames}
                onChangeText={setFeaturingNames}
              />
              <TextInput
                style={styles.input}
                placeholder="Prix FCFA (ex: 500)"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                value={trackPrice}
                onChangeText={setTrackPrice}
              />
              <TouchableOpacity
                style={[styles.input, { justifyContent: 'center' }]}
                onPress={async () => {
                  if (!user?.token) return;
                  setUploadingAudio(true);
                  try {
                    const picked = await pickAndUploadAudioFile(user.token);
                    if (picked) {
                      setAudioUrl(picked.url);
                      setAudioFileName(picked.fileName);
                    }
                  } catch (e: any) {
                    Alert.alert('Upload audio', e?.message || 'Erreur lors de la lecture du fichier');
                  } finally {
                    setUploadingAudio(false);
                  }
                }}
              >
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
                  {uploadingAudio
                    ? 'Upload audio en cours...'
                    : audioFileName
                    ? `🎵 ${audioFileName} ✓`
                    : '🎵 Choisir un fichier MP3 / WAV'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ marginBottom: 12 }}
                onPress={() => setIsExplicit((prev) => !prev)}
              >
                <Text style={{ color: '#D4D4D8', fontSize: 12, fontWeight: '700' }}>
                  {isExplicit ? '☑' : '☐'} Contenu Explicite (E)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(0, 138, 59, 0.12)',
                  borderColor: 'rgba(0, 138, 59, 0.4)',
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 12,
                }}
                onPress={() => setIsGlobalDistribution((prev) => !prev)}
              >
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
                  {isGlobalDistribution ? '☑' : '☐'} Distribution intégrale (+150 plateformes) —{' '}
                  {releaseType === 'ALBUM'
                    ? '15 000 F CFA'
                    : releaseType === 'EP'
                    ? '10 000 F CFA'
                    : '5 000 F CFA'}
                </Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 4 }}>
                  Publication CashPlay incluse. Délai effectif : minimum 14 jours ouvrables.
                </Text>
              </TouchableOpacity>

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
                  onPress={handlePublishLabelRelease}
                  disabled={publishing}
                >
                  {publishing ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.submitText}>Soumettre</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
      <MobileAdCampaignsSection token={user.token} />
      <MobileChangePasswordButton token={user.token} />
      <MobileSuggestionsButton token={user.token} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 14 },
  heroCard: {
    backgroundColor: '#0E1712',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderColor: 'rgba(16, 185, 129, 0.45)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  badgeText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  labelName: { color: '#FFF', fontSize: 22, fontWeight: '900', marginBottom: 12 },
  subBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121D17',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E3A2A',
    marginBottom: 12,
    gap: 10,
  },
  subTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  subMeta: { color: '#A7F3D0', fontSize: 11, marginTop: 2 },
  activateBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  activateText: { color: '#06281E', fontSize: 12, fontWeight: '900' },
  walletCard: {
    backgroundColor: '#0A0D0B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 12,
  },
  walletTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grossSub: { color: '#6EE7B7', fontSize: 11, marginTop: 2, fontWeight: '600' },
  subAccountsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  subAccountBox: {
    flex: 1,
    backgroundColor: '#121517',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  subAccountLabel: { color: '#9CA3AF', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  subAccountVal: { color: '#FFF', fontSize: 13, fontWeight: '800', marginTop: 2 },
  walletLabel: { color: '#A1A1AA', fontSize: 11 },
  walletAmount: { color: '#FFF', fontSize: 21, fontWeight: '900', marginTop: 2 },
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
  kpiVal: { color: '#FFF', fontSize: 17, fontWeight: '900' },
  kpiLbl: { color: '#9CA3AF', fontSize: 11 },
  publishBtn: {
    backgroundColor: CashPlayColors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  publishBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  sectionCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  addBtn: {
    backgroundColor: CashPlayColors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  emptyText: { color: '#71717A', fontSize: 13 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0C0E',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  rosterArtist: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  rosterSplit: { color: '#6EE7B7', fontSize: 12, marginTop: 2 },
  releaseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  releaseTitle: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  releaseStatus: { color: '#9CA3AF', fontSize: 11 },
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
    padding: 18,
  },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  modalCard: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  modalTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', marginBottom: 8 },
  warningNote: { color: '#FBBF24', fontSize: 11, marginBottom: 10 },
  fieldLabel: { color: '#A1A1AA', fontSize: 12, fontWeight: '600', marginBottom: 6 },
  chip: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
  },
  chipActive: { borderColor: CashPlayColors.primary, backgroundColor: 'rgba(0,138,59,0.2)' },
  chipText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  typeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#18181B',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  typeChipActive: { borderColor: CashPlayColors.primary, backgroundColor: 'rgba(0,138,59,0.2)' },
  typeChipText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  coverRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  coverPreview: { width: 46, height: 46, borderRadius: 8, backgroundColor: '#18181B' },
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
