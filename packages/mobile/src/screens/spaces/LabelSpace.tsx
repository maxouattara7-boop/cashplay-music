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

interface LabelSpaceProps {
  user: UserAuthData;
  onLogout?: () => void;
}

export const LabelSpace: React.FC<LabelSpaceProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    rosterCount: 0,
    releasesCount: 0,
    totalSales: 0,
    withdrawableXOF: 0,
  });
  const [roster, setRoster] = useState<any[]>([]);
  const [releases, setReleases] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Modal ajout d'artiste au roster
  const [showAddRoster, setShowAddRoster] = useState(false);
  const [artistStageName, setArtistStageName] = useState('');
  const [artistEmail, setArtistEmail] = useState('');
  const [artistSplitPct, setArtistSplitPct] = useState('70');
  const [savingRoster, setSavingRoster] = useState(false);

  const loadLabel = useCallback(async () => {
    setLoading(true);
    try {
      const data = await mobileApi.getLabelDashboard(user.token);
      setProfile(data.profile);
      setStats(data.stats || { rosterCount: 0, releasesCount: 0, totalSales: 0, withdrawableXOF: 0 });
      setRoster(data.roster || []);
      setReleases(data.releases || []);
      setPayouts(data.payouts || []);
    } catch (e: any) {
      Alert.alert('Erreur Espace Label', e?.message || 'Impossible de charger le tableau Label.');
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadLabel();
  }, [loadLabel]);

  const handleActivateSubscription = async () => {
    try {
      await mobileApi.activateLabelSubscription(user.token, 'ORANGE_BURKINA', user.identifier);
      Alert.alert('Abonnement activé', 'Votre licence annuelle Label (15 000 FCFA) est active.');
      loadLabel();
    } catch (e: any) {
      Alert.alert('Erreur paiement', e?.message || "Impossible d'activer l'abonnement.");
    }
  };

  const handleAdjustSplit = async (relationId: string, nextPct: number) => {
    const bounded = Math.max(0, Math.min(100, nextPct));
    try {
      await mobileApi.updateLabelRosterSplit(user.token, relationId, bounded);
      loadLabel();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message || 'Modification du split impossible.');
    }
  };

  const handleAddRosterArtist = async () => {
    if (!artistStageName.trim()) {
      Alert.alert('Nom requis', 'Saisissez le nom de scène de l’artiste.');
      return;
    }
    setSavingRoster(true);
    try {
      await mobileApi.addLabelRosterArtist(user.token, {
        stageName: artistStageName.trim(),
        email: artistEmail.trim() || undefined,
        artistSplitPct: Number(artistSplitPct) || 70,
      });
      setShowAddRoster(false);
      setArtistStageName('');
      setArtistEmail('');
      loadLabel();
    } catch (e: any) {
      Alert.alert('Erreur Roster', e?.message || "Impossible d'ajouter cet artiste.");
    } finally {
      setSavingRoster(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* En-tête Exécutif Label */}
      <View style={styles.heroCard}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>DIRECTION LABEL & ROSTER</Text>
        </View>
        <Text style={styles.labelName}>{profile?.labelName || user.name}</Text>

        {/* Statut Abonnement */}
        <View style={styles.subBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subTitle}>
              {profile?.isSubscriptionActive ? 'Licence Label Active' : 'Abonnement Annuel Label (15 000 F)'}
            </Text>
            <Text style={styles.subMeta}>
              {profile?.isSubscriptionActive
                ? 'Catalogue & distribution illimitée pour votre roster'
                : 'Activez votre licence pour distribuer vos artistes'}
            </Text>
          </View>
          {!profile?.isSubscriptionActive && (
            <TouchableOpacity style={styles.activateBtn} onPress={handleActivateSubscription}>
              <Text style={styles.activateText}>Activer</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.walletCard}>
          <View>
            <Text style={styles.walletLabel}>Revenus nets Label</Text>
            <Text style={styles.walletAmount}>
              {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} FCFA
            </Text>
          </View>
          <TouchableOpacity style={styles.withdrawBtn} onPress={() => setShowPayoutModal(true)}>
            <Text style={styles.withdrawBtnText}>Retirer</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.rosterCount}</Text>
            <Text style={styles.kpiLbl}>Artistes</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.releasesCount}</Text>
            <Text style={styles.kpiLbl}>Sorties</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{stats.totalSales}</Text>
            <Text style={styles.kpiLbl}>Ventes</Text>
          </View>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      {/* Roster & Splits */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Roster & Répartition (Splits)</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddRoster(true)}>
            <Text style={styles.addBtnText}>+ Artiste</Text>
          </TouchableOpacity>
        </View>

        {roster.length === 0 ? (
          <Text style={styles.emptyText}>Aucun artiste rattaché pour le moment.</Text>
        ) : (
          roster.map((rel) => (
            <View key={rel.id} style={styles.rosterRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rosterArtist}>{rel.artist?.stageName || 'Artiste'}</Text>
                <Text style={styles.rosterSplit}>
                  Artiste {rel.artistSplitPct}% • Label {rel.labelSplitPct}%
                </Text>
              </View>
              <View style={styles.splitActions}>
                <TouchableOpacity
                  style={styles.splitStepBtn}
                  onPress={() => handleAdjustSplit(rel.id, rel.artistSplitPct - 5)}
                >
                  <Text style={styles.splitStepText}>-5%</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.splitStepBtn}
                  onPress={() => handleAdjustSplit(rel.id, rel.artistSplitPct + 5)}
                >
                  <Text style={styles.splitStepText}>+5%</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Catalogue du Label */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Sorties gérées ({releases.length})</Text>
        {releases.length === 0 ? (
          <Text style={styles.emptyText}>Aucune sortie enregistrée sous ce label.</Text>
        ) : (
          releases.slice(0, 8).map((r) => (
            <View key={r.id} style={styles.releaseRow}>
              <Text style={styles.releaseTitle}>{r.title}</Text>
              <Text style={styles.releaseStatus}>{r.status || 'PENDING_REVIEW'}</Text>
            </View>
          ))
        )}
      </View>

      {/* Retraits */}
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

      <Modal
        visible={showAddRoster}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddRoster(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ajouter un Artiste au Roster</Text>
            <TextInput
              style={styles.input}
              placeholder="Nom de scène de l'artiste"
              placeholderTextColor="#6B7280"
              value={artistStageName}
              onChangeText={setArtistStageName}
            />
            <TextInput
              style={styles.input}
              placeholder="Email du compte artiste (optionnel)"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              keyboardType="email-address"
              value={artistEmail}
              onChangeText={setArtistEmail}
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
                onPress={() => setShowAddRoster(false)}
                disabled={savingRoster}
              >
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleAddRosterArtist}
                disabled={savingRoster}
              >
                {savingRoster ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.submitText}>Ajouter</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0A0D0B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    marginBottom: 12,
  },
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
  splitActions: { flexDirection: 'row', gap: 6 },
  splitStepBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  splitStepText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  releaseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  releaseTitle: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  releaseStatus: { color: '#9CA3AF', fontSize: 12 },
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
