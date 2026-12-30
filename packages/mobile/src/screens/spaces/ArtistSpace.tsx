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
  Linking,
} from 'react-native';
import { CashPlayColors } from '../../theme/colors';
import { mobileApi } from '../../services/api.service';
import { MobilePayoutModal } from '../../components/MobilePayoutModal';
import { MobileAdCampaignsSection } from '../../components/MobileAdCampaignsSection';
import { MobileChangePasswordButton } from '../../components/MobileChangePasswordModal';
import { MobileSuggestionsButton } from '../../components/MobileSuggestionsButton';
import { OFFICIAL_GENRES, hasForbiddenStreamingLink } from '../../constants/music';
import { pickAndUploadAudioFile } from '../../utils/audioPicker';
import type { UserAuthData } from '../AuthScreen';

interface ArtistSpaceProps {
  user: UserAuthData;
  onLogout?: () => void;
}

interface AlbumTrackDraft {
  title: string;
  priceXOF: string;
  audioUrl: string;
  featuringNames: string;
  isExplicit: boolean;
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
    salesRevenueXOF: 0,
    playlistRevenueXOF: 0,
    totalGeneratedXOF: 0,
    totalViews: 0,
    totalStreams: 0,
    withdrawableXOF: 0,
  });
  const [tracks, setTracks] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Modal Publication Album/EP ou Single
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [genre, setGenre] = useState<string>(OFFICIAL_GENRES[0]);
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [singlePriceXOF, setSinglePriceXOF] = useState('500');
  const [singleAudioUrl, setSingleAudioUrl] = useState(DEFAULT_AUDIO);
  const [singleAudioName, setSingleAudioName] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [singleFeaturing, setSingleFeaturing] = useState('');
  const [singleExplicit, setSingleExplicit] = useState(false);
  const [isGlobalDistribution, setIsGlobalDistribution] = useState(false);
  const [isAlloMusicDistribution, setIsAlloMusicDistribution] = useState(false);
  const [releasePriceXOF, setReleasePriceXOF] = useState('2000');
  const [featuringSuggestions, setFeaturingSuggestions] = useState<any[]>([]);
  const [albumTracks, setAlbumTracks] = useState<AlbumTrackDraft[]>([
    { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
  ]);
  const [publishing, setPublishing] = useState(false);

  // Modal Profil Public & Carte BBDA/BURIDA
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [bio, setBio] = useState('');
  const [photoProUrl, setPhotoProUrl] = useState('');
  const [cardPhotoUrl, setCardPhotoUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [snapchatUrl, setSnapchatUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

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
          salesRevenueXOF: 0,
          playlistRevenueXOF: 0,
          totalGeneratedXOF: 0,
          totalViews: 0,
          totalStreams: 0,
          withdrawableXOF: 0,
        }
      );
      setTracks(dash.tracks || []);
      setPayouts(payoutRes.payouts || []);
      if (dash.profile) {
        setBio(dash.profile.bio || '');
        setPhotoProUrl(dash.profile.photoProUrl || '');
        setCardPhotoUrl(dash.profile.cardPhotoUrl || '');
        setFacebookUrl(dash.profile.facebookUrl || '');
        setSnapchatUrl(dash.profile.snapchatUrl || '');
        setYoutubeUrl(dash.profile.youtubeUrl || '');
      }
    } catch (e: any) {
      Alert.alert('Erreur Espace Artiste', e?.message || 'Impossible de charger vos sons.');
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const q = singleFeaturing.split(',').pop()?.trim() || '';
    if (q.length < 2) {
      setFeaturingSuggestions([]);
      return;
    }
    mobileApi
      .searchArtists(q)
      .then((res) => setFeaturingSuggestions(res.artists || []))
      .catch(() => setFeaturingSuggestions([]));
  }, [singleFeaturing]);

  const handleSaveProfile = async () => {
    if (
      hasForbiddenStreamingLink(facebookUrl) ||
      hasForbiddenStreamingLink(snapchatUrl) ||
      hasForbiddenStreamingLink(youtubeUrl)
    ) {
      Alert.alert(
        'Lien non autorisé',
        'Les liens vers d’autres plateformes de streaming (Spotify, Boomplay, Deezer, Apple Music…) sont interdits.'
      );
      return;
    }
    setSavingProfile(true);
    try {
      await mobileApi.updateMyArtistProfile(user.token, {
        bio,
        photoProUrl,
        cardPhotoUrl,
        facebookUrl,
        snapchatUrl,
        youtubeUrl,
      });
      setShowProfileModal(false);
      Alert.alert('Profil mis à jour', 'Votre profil public et votre carte artiste ont été enregistrés.');
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message || 'Sauvegarde impossible.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePublish = async () => {
    if (!releaseTitle.trim()) {
      Alert.alert('Titre requis', 'Saisissez le titre du projet.');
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
              featuringNames: singleFeaturing.trim(),
              isExplicit: singleExplicit,
            },
          ]
        : albumTracks
            .filter((t) => t.title.trim().length > 0)
            .map((t) => ({
              title: t.title.trim(),
              priceXOF: Math.max(100, Number(t.priceXOF) || 500),
              audioUrl: t.audioUrl.trim() || DEFAULT_AUDIO,
              featuringNames: t.featuringNames.trim(),
              isExplicit: t.isExplicit,
            }));

    if (items.length === 0) {
      Alert.alert('Morceau requis', "Ajoutez au moins un son dans l'album / EP.");
      return;
    }

    setPublishing(true);
    try {
      const { release } = await mobileApi.createRelease(user.token, {
        title: releaseTitle.trim(),
        type: releaseType,
        genre,
        coverUrl: coverUrl.trim(),
        isGlobalDistribution,
        isAlloMusicDistribution,
        tracksCount: items.length,
        priceXOF:
          releaseType === 'SINGLE'
            ? Number(singlePriceXOF) || 500
            : Number(releasePriceXOF) || 2000,
      });

      for (let i = 0; i < items.length; i++) {
        await mobileApi.createTrack(user.token, {
          releaseId: release.id,
          title: items[i].title,
          durationSeconds: 200,
          trackNumber: i + 1,
          priceXOF: items[i].priceXOF,
          isExplicit: items[i].isExplicit,
          featuringNames: items[i].featuringNames || undefined,
          audioMasterUrl: items[i].audioUrl,
          audioPreviewUrl: items[i].audioUrl,
        });
      }

      setShowPublishModal(false);
      setReleaseTitle('');
      setSingleFeaturing('');
      setSingleExplicit(false);
      setAlbumTracks([
        { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
      ]);
      if (release?.distributionFeeXOF > 0 && !release?.isDistributionPaid) {
        await mobileApi.payReleaseDistribution(user.token, release.id, 'SASPAY_CHECKOUT');
      }
      Alert.alert('Ajouté avec succès', 'Votre création et votre paiement SasPay ont été enregistrés.');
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
      <View style={styles.heroCard}>
        {profile?.isVerifiedArtist && (
          <View style={styles.badgeRow}>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓ Artiste vérifié</Text>
            </View>
          </View>
        )}
        <Text style={styles.stageName}>{profile?.stageName || user.name}</Text>
        <Text style={styles.subTitle}>
          Gérez vos sons et albums en ligne, suivez chaque paiement reçu et retirez vos revenus.
        </Text>

        <View style={styles.walletCard}>
          <View style={styles.walletTopRow}>
            <View>
              <Text style={styles.walletLabel}>Solde (Total généré)</Text>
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
            <TouchableOpacity
              style={styles.withdrawBtn}
              onPress={() => setShowPayoutModal(true)}
            >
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
            <Text style={styles.kpiVal}>{tracks.length}</Text>
            <Text style={styles.kpiLbl}>Sons en ligne</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{totalPayments}</Text>
            <Text style={styles.kpiLbl}>Paiements</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.totalViews ?? 0}</Text>
            <Text style={styles.kpiLbl}>Vues</Text>
          </View>
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => setShowProfileModal(true)}
        >
          <Text style={styles.profileBtnText}>Profil &amp; Carte BBDA/BURIDA</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.publishCta}
          onPress={() => setShowPublishModal(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.publishCtaText}>+ Ajouter un Album/EP ou Single</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Mes Sons &amp; Albums ({tracks.length})</Text>
        {tracks.length === 0 ? (
          <Text style={styles.emptyText}>
            Vous n’avez pas encore ajouté de son.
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
                  <Text style={styles.releaseTitle}>
                    {track.title}{track.isExplicit ? ' [E]' : ''}
                  </Text>
                  <Text style={styles.releaseMeta}>
                    {track.release?.type || 'SINGLE'} • {track.priceXOF} F
                    {track.featuringNames ? ` • feat. ${track.featuringNames}` : ''}
                  </Text>
                  <View style={styles.statsInline}>
                    <Text style={styles.paymentCountText}>
                      {track.viewCount ?? 0} vues • {track.streamCount ?? 0} écoutes • {payments} paiement{payments > 1 ? 's' : ''}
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
          Alert.alert('Demande envoyée', 'Votre retrait Mobile Money est en cours de traitement.');
          loadData();
        }}
      />

      {/* Modal Ajouter un Album/EP ou Single */}
      <Modal
        visible={showPublishModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Ajouter un Album/EP ou Single</Text>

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
                placeholder={releaseType === 'SINGLE' ? 'Titre du son' : `Titre de l'${releaseType}`}
                placeholderTextColor="#6B7280"
                value={releaseTitle}
                onChangeText={setReleaseTitle}
              />

              <Text style={styles.label}>Genre musical</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {OFFICIAL_GENRES.map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.genreChip, genre === g && styles.genreChipActive]}
                      onPress={() => setGenre(g)}
                    >
                      <Text style={styles.genreChipText}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.coverRow}>
                <Image
                  source={{ uri: coverUrl || DEFAULT_COVER }}
                  style={styles.coverPreview}
                />
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Lien pochette (1250×1250 HTTPS)"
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
                    placeholder="Artiste en featuring (optionnel)"
                    placeholderTextColor="#6B7280"
                    value={singleFeaturing}
                    onChangeText={setSingleFeaturing}
                  />
                  {featuringSuggestions.length > 0 && (
                    <View style={styles.suggestionsBox}>
                      {featuringSuggestions.map((s) => (
                        <TouchableOpacity
                          key={s.id}
                          onPress={() => {
                            setSingleFeaturing(s.stageName);
                            setFeaturingSuggestions([]);
                          }}
                          style={styles.suggestionItem}
                        >
                          <Text style={styles.suggestionText}>{s.stageName}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                  <TextInput
                    style={styles.input}
                    placeholder="Prix du son en FCFA (ex: 500)"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                    value={singlePriceXOF}
                    onChangeText={setSinglePriceXOF}
                  />
                  <TouchableOpacity
                    style={[styles.input, { justifyContent: 'center' }]}
                    onPress={async () => {
                      if (!user?.token) return;
                      setUploadingAudio(true);
                      try {
                        const picked = await pickAndUploadAudioFile(user.token);
                        if (picked) {
                          setSingleAudioUrl(picked.url);
                          setSingleAudioName(picked.fileName);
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
                        : singleAudioName
                        ? `🎵 ${singleAudioName} ✓`
                        : '🎵 Choisir un fichier MP3 / WAV'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.explicitRow}
                    onPress={() => setSingleExplicit((prev) => !prev)}
                  >
                    <Text style={styles.explicitText}>
                      {singleExplicit ? '☑' : '☐'} Contenu Explicite (affiche badge E)
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.albumBox}>
                  <View style={styles.albumHeader}>
                    <Text style={styles.albumLabel}>
                      Morceaux ({albumTracks.length})
                    </Text>
                    <TouchableOpacity
                      style={styles.addTrackChip}
                      onPress={() =>
                        setAlbumTracks((prev) => [
                          ...prev,
                          {
                            title: '',
                            priceXOF: '500',
                            audioUrl: DEFAULT_AUDIO,
                            featuringNames: '',
                            isExplicit: false,
                          },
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
                      <TextInput
                        style={styles.input}
                        placeholder="Featuring (optionnel)"
                        placeholderTextColor="#6B7280"
                        value={tr.featuringNames}
                        onChangeText={(val) =>
                          setAlbumTracks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, featuringNames: val } : item
                            )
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
                          placeholder="Lien audio MP3/WAV"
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
                      <TouchableOpacity
                        onPress={() =>
                          setAlbumTracks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, isExplicit: !item.isExplicit } : item
                            )
                          )
                        }
                      >
                        <Text style={styles.explicitText}>
                          {tr.isExplicit ? '☑' : '☐'} Explicite (E)
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(0, 138, 59, 0.12)',
                  borderColor: 'rgba(0, 138, 59, 0.4)',
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 12,
                }}
                onPress={() => setIsGlobalDistribution((prev) => !prev)}
              >
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
                  {isGlobalDistribution ? '☑' : '☐'} Distribution intégrale (+150 plateformes) — +
                  {(releaseType === 'ALBUM' ? 15000 : releaseType === 'EP' ? 10000 : 5000).toLocaleString('fr-FR')} F CFA
                </Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 4 }}>
                  Total à payer ({releaseType}) :{' '}
                  {(() => {
                    const base = releaseType === 'SINGLE' ? 2000 : 5000;
                    const surplus = releaseType === 'ALBUM' ? 15000 : releaseType === 'EP' ? 10000 : 5000;
                    const tracksCount = releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length);
                    const alloSurplus = isAlloMusicDistribution ? tracksCount * 10000 : 0;
                    const total = (isGlobalDistribution ? base + surplus : base) + alloSurplus;
                    return `${total.toLocaleString('fr-FR')} F CFA`;
                  })()}
                  {isGlobalDistribution ? ' • Délai min. : 14 jours ouvrables' : ''}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: isAlloMusicDistribution ? 'rgba(245, 158, 11, 0.14)' : '#18181B',
                  borderWidth: 1,
                  borderColor: isAlloMusicDistribution ? '#F59E0B' : '#27272A',
                  borderRadius: 12,
                  padding: 12,
                  marginTop: 8,
                }}
                onPress={() => {
                  if (!profile?.isVerifiedArtist) {
                    Alert.alert(
                      'Vérification BBDA/BURIDA requise',
                      'Votre carte BBDA/BURIDA doit être validée par l’administration pour activer Allo Music Burkina.'
                    );
                    return;
                  }
                  setIsAlloMusicDistribution((prev) => !prev);
                }}
              >
                <Text style={{ color: '#FCD34D', fontSize: 12, fontWeight: '800' }}>
                  {isAlloMusicDistribution ? '☑' : '☐'} Distribution Allo Music Burkina — +
                  {((releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length)) * 10000).toLocaleString('fr-FR')} F CFA
                </Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 4 }}>
                  10 000 F CFA / chanson • Vérification BBDA requise • En cochant, vous acceptez les{' '}
                  <Text
                    style={{ color: '#00D05B', textDecorationLine: 'underline', fontWeight: '700' }}
                    onPress={() => Linking.openURL('https://cashplay-music.onrender.com/allomusic-cgu')}
                  >
                    Conditions générales Allo Music
                  </Text>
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

      {/* Modal Profil Public & Carte BBDA/BURIDA */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Profil Public &amp; Carte BBDA/BURIDA</Text>
              <TextInput
                style={styles.input}
                placeholder="URL Photo de profil"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                value={photoProUrl}
                onChangeText={setPhotoProUrl}
              />
              <TextInput
                style={[styles.input, { minHeight: 64 }]}
                multiline
                placeholder="Biographie"
                placeholderTextColor="#6B7280"
                value={bio}
                onChangeText={setBio}
              />
              <TextInput
                style={styles.input}
                placeholder="Lien Facebook"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                value={facebookUrl}
                onChangeText={setFacebookUrl}
              />
              <TextInput
                style={styles.input}
                placeholder="Lien Snapchat"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                value={snapchatUrl}
                onChangeText={setSnapchatUrl}
              />
              <TextInput
                style={styles.input}
                placeholder="Lien YouTube"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                value={youtubeUrl}
                onChangeText={setYoutubeUrl}
              />
              <TextInput
                style={styles.input}
                placeholder="URL Photo Carte d'Artiste (BBDA/BURIDA)"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                value={cardPhotoUrl}
                onChangeText={setCardPhotoUrl}
              />
              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(0, 138, 59, 0.12)',
                  borderColor: 'rgba(0, 138, 59, 0.4)',
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 12,
                }}
                onPress={() => setIsGlobalDistribution((prev) => !prev)}
              >
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
                  {isGlobalDistribution ? '☑' : '☐'} Distribution intégrale (+150 plateformes) — +
                  {(releaseType === 'ALBUM' ? 15000 : releaseType === 'EP' ? 10000 : 5000).toLocaleString('fr-FR')} F CFA
                </Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 4 }}>
                  Total à payer ({releaseType}) :{' '}
                  {(() => {
                    const base = releaseType === 'SINGLE' ? 2000 : 5000;
                    const surplus = releaseType === 'ALBUM' ? 15000 : releaseType === 'EP' ? 10000 : 5000;
                    const tracksCount = releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length);
                    const alloSurplus = isAlloMusicDistribution ? tracksCount * 10000 : 0;
                    const total = (isGlobalDistribution ? base + surplus : base) + alloSurplus;
                    return `${total.toLocaleString('fr-FR')} F CFA`;
                  })()}
                  {isGlobalDistribution ? ' • Délai min. : 14 jours ouvrables' : ''}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: isAlloMusicDistribution ? 'rgba(245, 158, 11, 0.14)' : '#18181B',
                  borderWidth: 1,
                  borderColor: isAlloMusicDistribution ? '#F59E0B' : '#27272A',
                  borderRadius: 12,
                  padding: 12,
                  marginTop: 8,
                }}
                onPress={() => {
                  if (!profile?.isVerifiedArtist) {
                    Alert.alert(
                      'Vérification BBDA/BURIDA requise',
                      'Votre carte BBDA/BURIDA doit être validée par l’administration pour activer Allo Music Burkina.'
                    );
                    return;
                  }
                  setIsAlloMusicDistribution((prev) => !prev);
                }}
              >
                <Text style={{ color: '#FCD34D', fontSize: 12, fontWeight: '800' }}>
                  {isAlloMusicDistribution ? '☑' : '☐'} Distribution Allo Music Burkina — +
                  {((releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length)) * 10000).toLocaleString('fr-FR')} F CFA
                </Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11, marginTop: 4 }}>
                  10 000 F CFA / chanson • Vérification BBDA requise • En cochant, vous acceptez les{' '}
                  <Text
                    style={{ color: '#00D05B', textDecorationLine: 'underline', fontWeight: '700' }}
                    onPress={() => Linking.openURL('https://cashplay-music.onrender.com/allomusic-cgu')}
                  >
                    Conditions générales Allo Music
                  </Text>
                </Text>
              </TouchableOpacity>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowProfileModal(false)}
                  disabled={savingProfile}
                >
                  <Text style={styles.cancelText}>Fermer</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleSaveProfile}
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.submitText}>Enregistrer</Text>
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
    backgroundColor: '#111612',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.38)',
  },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  badge: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  badgeText: { color: '#FCD34D', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  verifiedBadge: {
    backgroundColor: 'rgba(0, 138, 59, 0.2)',
    borderColor: CashPlayColors.primary,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  verifiedText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800' },
  stageName: { color: '#FFF', fontSize: 22, fontWeight: '900' },
  subTitle: { color: '#9CA3AF', fontSize: 12, marginTop: 2, marginBottom: 14 },
  walletCard: {
    backgroundColor: '#0A0D0B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.45)',
    marginBottom: 12,
  },
  walletTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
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
  actionRow: { gap: 8 },
  profileBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  profileBtnText: { color: '#6EE7B7', fontSize: 13, fontWeight: '800' },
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
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  modalCard: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  modalTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', marginBottom: 12 },
  label: { color: '#A1A1AA', fontSize: 12, fontWeight: '600', marginBottom: 6 },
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
  genreChip: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
  },
  genreChipActive: { borderColor: CashPlayColors.primary, backgroundColor: 'rgba(0,138,59,0.2)' },
  genreChipText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  coverRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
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
  suggestionsBox: {
    backgroundColor: '#18181B',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 10,
    padding: 4,
  },
  suggestionItem: { padding: 8 },
  suggestionText: { color: '#FFF', fontSize: 12 },
  explicitRow: { marginBottom: 12 },
  explicitText: { color: '#D4D4D8', fontSize: 12, fontWeight: '700' },
  albumBox: { gap: 8, marginBottom: 8 },
  albumHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
