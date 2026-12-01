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
} from 'react-native';
import { CashPlayColors } from '../../theme/colors';
import { mobileApi } from '../../services/api.service';
import { MobilePayoutModal } from '../../components/MobilePayoutModal';
import type { UserAuthData } from '../AuthScreen';

interface ArtistSpaceProps {
  user: UserAuthData;
  onLogout?: () => void;
}

const MODERATION_BADGE: Record<string, { label: string; color: string }> = {
  PENDING_REVIEW: { label: 'En attente de validation', color: '#F59E0B' },
  APPROVED: { label: 'Publié', color: '#10B981' },
  REJECTED: { label: 'Refusé', color: '#EF4444' },
  SUSPENDED: { label: 'Suspendu', color: '#F97316' },
};

export const ArtistSpace: React.FC<ArtistSpaceProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({ totalSales: 0, totalStreams: 0, withdrawableXOF: 0 });
  const [releases, setReleases] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Modal de soumission d'une œuvre
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [genre, setGenre] = useState('Afrobeats');
  const [priceXOF, setPriceXOF] = useState('500');
  const [audioUrl, setAudioUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600');
  const [publishing, setPublishing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, payoutRes] = await Promise.all([
        mobileApi.getArtistDashboard(user.token),
        mobileApi.getMyPayouts(user.token).catch(() => ({ payouts: [] })),
      ]);
      setProfile(dash.profile);
      setStats(dash.stats || { totalSales: 0, totalStreams: 0, withdrawableXOF: 0 });
      setReleases(dash.releases || []);
      setPayouts(payoutRes.payouts || []);
    } catch (e: any) {
      Alert.alert('Erreur Studio Artiste', e?.message || 'Impossible de charger vos statistiques.');
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePublish = async () => {
    if (!releaseTitle.trim() || !audioUrl.trim()) {
      Alert.alert('Champs requis', 'Indiquez un titre et le lien du fichier audio master.');
      return;
    }
    const price = Math.max(100, Number(priceXOF) || 500);
    setPublishing(true);
    try {
      const { release } = await mobileApi.createRelease(user.token, {
        title: releaseTitle.trim(),
        type: releaseType,
        genre: genre.trim() || 'Afrobeats',
        coverUrl: coverUrl.trim(),
        isGlobalDistribution: true,
      });

      await mobileApi.createTrack(user.token, {
        releaseId: release.id,
        title: releaseTitle.trim(),
        durationSeconds: 195,
        priceXOF: price,
        audioMasterUrl: audioUrl.trim(),
        audioPreviewUrl: audioUrl.trim(),
      });

      await mobileApi.payReleaseDistribution(
        user.token,
        release.id,
        'ORANGE_BURKINA',
        user.identifier
      );

      setShowPublishModal(false);
      setReleaseTitle('');
      setAudioUrl('');
      Alert.alert(
        'Œuvre soumise !',
        'Votre sortie a été envoyée à la modération CashPlay avant mise en ligne.'
      );
      loadData();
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
      {/* En-tête Studio Artiste */}
      <View style={styles.heroCard}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>STUDIO ARTISTE CRÉATEUR • 80% NET</Text>
        </View>
        <Text style={styles.stageName}>{profile?.stageName || user.name}</Text>
        <Text style={styles.subTitle}>
          Ventes directes aux fans • Rémunération instantanée Mobile Money
        </Text>

        <View style={styles.walletCard}>
          <View>
            <Text style={styles.walletLabel}>Solde retirable (80% net)</Text>
            <Text style={styles.walletAmount}>
              {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} FCFA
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
            <Text style={styles.kpiVal}>{stats.totalSales}</Text>
            <Text style={styles.kpiLbl}>Ventes</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.totalStreams}</Text>
            <Text style={styles.kpiLbl}>Écoutes</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{releases.length}</Text>
            <Text style={styles.kpiLbl}>Sorties</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.publishCta}
        onPress={() => setShowPublishModal(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.publishCtaText}>+ Publier une œuvre (Single / EP / Album)</Text>
      </TouchableOpacity>

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      {/* Liste des sorties */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Mes sorties & statut de modération</Text>
        {releases.length === 0 ? (
          <Text style={styles.emptyText}>Aucune œuvre publiée pour le moment.</Text>
        ) : (
          releases.map((rel) => {
            const mod = MODERATION_BADGE[rel.status] || {
              label: rel.status || 'En cours',
              color: '#9CA3AF',
            };
            return (
              <View key={rel.id} style={styles.releaseRow}>
                <View style={styles.releaseInfo}>
                  <Text style={styles.releaseTitle}>{rel.title}</Text>
                  <Text style={styles.releaseMeta}>
                    {rel.type} • {rel.genre} • DSP : {rel.dspStatus || 'NOT_APPLICABLE'}
                  </Text>
                  {!!rel.moderationNote && (
                    <Text style={styles.moderationNote}>Note admin : {rel.moderationNote}</Text>
                  )}
                </View>
                <View style={[styles.statusPill, { borderColor: mod.color }]}>
                  <Text style={[styles.statusPillText, { color: mod.color }]}>{mod.label}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Historique Retraits */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Historique des retraits</Text>
        {payouts.length === 0 ? (
          <Text style={styles.emptyText}>Aucun retrait demandé.</Text>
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

      {/* Modal Publication Rapide */}
      <Modal
        visible={showPublishModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouvelle Sortie Musicale</Text>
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
            <TextInput
              style={styles.input}
              placeholder="Genre (Afrobeats, Rap, Coupé-Décalé...)"
              placeholderTextColor="#6B7280"
              value={genre}
              onChangeText={setGenre}
            />
            <TextInput
              style={styles.input}
              placeholder="Prix unitaire FCFA (ex: 500)"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              value={priceXOF}
              onChangeText={setPriceXOF}
            />
            <TextInput
              style={styles.input}
              placeholder="Lien Audio Master (MP3/WAV HTTPS)"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              value={audioUrl}
              onChangeText={setAudioUrl}
            />
            <TextInput
              style={styles.input}
              placeholder="Lien Pochette (HTTPS)"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              value={coverUrl}
              onChangeText={setCoverUrl}
            />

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
                  <Text style={styles.submitText}>Soumettre</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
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
  releaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0B0C0E',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 8,
  },
  releaseInfo: { flex: 1 },
  releaseTitle: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  releaseMeta: { color: '#A1A1AA', fontSize: 11, marginTop: 2 },
  moderationNote: { color: '#FBBF24', fontSize: 11, marginTop: 4 },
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
    backgroundColor: 'rgba(0,0,0,0.8)',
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
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#18181B',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  typeChipActive: { borderColor: '#F59E0B', backgroundColor: 'rgba(245, 158, 11, 0.16)' },
  typeChipText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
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
