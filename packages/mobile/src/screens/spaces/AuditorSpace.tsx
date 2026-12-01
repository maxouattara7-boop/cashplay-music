import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  ActivityIndicator,
} from 'react-native';
import { CashPlayColors } from '../../theme/colors';
import { mobileApi } from '../../services/api.service';
import { offlineVault } from '../../services/offlineVault.service';
import type { UserAuthData } from '../AuthScreen';

interface AuditorSpaceProps {
  user: UserAuthData;
  onNavigateToLibrary: () => void;
  onLogout?: () => void;
}

export const AuditorSpace: React.FC<AuditorSpaceProps> = ({
  user,
  onNavigateToLibrary,
  onLogout,
}) => {
  const [loading, setLoading] = useState(true);
  const [purchasesCount, setPurchasesCount] = useState(0);
  const [offlineCount, setOfflineCount] = useState(0);
  const [preOrdersCount, setPreOrdersCount] = useState(0);
  const [qualifiedReferrals, setQualifiedReferrals] = useState(0);
  const [freeDownloadsEarned, setFreeDownloadsEarned] = useState(0);
  const [referralCode, setReferralCode] = useState(user.referralCode || 'CASHPLAY');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      mobileApi.getMyLibrary(user.token),
      mobileApi.getAffiliationStats(user.token),
      mobileApi.getPreOrders(),
    ])
      .then(([libRes, affRes, preRes]) => {
        if (!active) return;
        if (libRes.status === 'fulfilled') {
          setPurchasesCount(libRes.value.purchases?.length || 0);
        }
        if (affRes.status === 'fulfilled') {
          setReferralCode(affRes.value.referralCode || user.referralCode || 'CASHPLAY');
          setQualifiedReferrals(
            affRes.value.qualifiedCount ?? affRes.value.qualifiedReferralsCount ?? 0
          );
          setFreeDownloadsEarned(affRes.value.freeDownloadsEarned ?? 0);
        }
        if (preRes.status === 'fulfilled') {
          setPreOrdersCount(preRes.value.releases?.length || 0);
        }
        setOfflineCount(offlineVault.getOfflineTracks().length);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.token, user.referralCode]);

  const progressPct = Math.min(100, ((qualifiedReferrals % 10) / 10) * 100);

  const handleShareCode = async () => {
    await Share.share({
      message: `Découvre les exclusivités musique sur CashPlay Music ! Utilise mon code ${referralCode} lors de ton inscription.`,
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* En-tête distinctif Mélomane */}
      <View style={styles.heroCard}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>ESPACE MÉLOMANE • AUDITEUR</Text>
        </View>
        <Text style={styles.userName}>{user.name}</Text>
        <Text style={styles.identifier}>{user.identifier}</Text>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{purchasesCount}</Text>
            <Text style={styles.kpiLabel}>Titres achetés</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{offlineCount}</Text>
            <Text style={styles.kpiLabel}>Coffre .cpm</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{freeDownloadsEarned}</Text>
            <Text style={styles.kpiLabel}>Titres offerts</Text>
          </View>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={CashPlayColors.primary} />
          <Text style={styles.loadingText}>Synchronisation de votre bibliothèque…</Text>
        </View>
      )}

      {/* Accès direct Coffre-Fort Hors-Ligne */}
      <TouchableOpacity style={styles.vaultCard} onPress={onNavigateToLibrary} activeOpacity={0.85}>
        <View style={styles.vaultIconBox}>
          <Text style={styles.vaultIcon}>🔐</Text>
        </View>
        <View style={styles.vaultInfo}>
          <Text style={styles.vaultTitle}>Mon Coffre-Fort Hors-Ligne (.cpm)</Text>
          <Text style={styles.vaultSub}>
            Écoutez vos achats chiffrés sans connexion internet ({offlineCount} téléchargés).
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      {/* Exclusivités & Préventes */}
      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Préventes & Exclusivités CashPlay</Text>
        <Text style={styles.sectionDesc}>
          {preOrdersCount > 0
            ? `${preOrdersCount} sortie(s) en avant-première J-14 sont disponibles avant Spotify et Apple Music.`
            : 'Consultez l’accueil pour soutenir vos artistes préférés en avant-première.'}
        </Text>
      </View>

      {/* Parrainage Auditeur */}
      <View style={styles.referralCard}>
        <View style={styles.referralHeader}>
          <Text style={styles.sectionTitle}>Parrainage : 10 amis = 1 titre offert</Text>
          <Text style={styles.referralCount}>{qualifiedReferrals} / 10</Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>

        <View style={styles.codeBox}>
          <View>
            <Text style={styles.codeLabel}>Votre code d’invitation</Text>
            <Text style={styles.codeValue}>{referralCode}</Text>
          </View>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShareCode}>
            <Text style={styles.shareBtnText}>Partager</Text>
          </TouchableOpacity>
        </View>
      </View>

      {onLogout && (
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 14 },
  heroCard: {
    backgroundColor: '#12131A',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderColor: 'rgba(139, 92, 246, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  badgeText: { color: '#C4B5FD', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  userName: { color: '#FFF', fontSize: 22, fontWeight: '900' },
  identifier: { color: '#A1A1AA', fontSize: 13, marginTop: 2, marginBottom: 16 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#0C0D10',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  kpiValue: { color: '#FFF', fontSize: 19, fontWeight: '900' },
  kpiLabel: { color: '#9CA3AF', fontSize: 11, marginTop: 2 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loadingText: { color: '#9CA3AF', fontSize: 12 },
  vaultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 138, 59, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.35)',
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  vaultIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultIcon: { fontSize: 20 },
  vaultInfo: { flex: 1 },
  vaultTitle: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  vaultSub: { color: '#A7F3D0', fontSize: 12, marginTop: 2 },
  arrow: { color: '#FFF', fontSize: 24, fontWeight: '700' },
  infoCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', marginBottom: 4 },
  sectionDesc: { color: '#A1A1AA', fontSize: 13, lineHeight: 19 },
  referralCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 12,
  },
  referralHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  referralCount: { color: CashPlayColors.primaryLight, fontSize: 14, fontWeight: '900' },
  progressTrack: {
    height: 8,
    backgroundColor: '#27272A',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: CashPlayColors.primary },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0C0D10',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  codeLabel: { color: '#71717A', fontSize: 11 },
  codeValue: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  shareBtn: {
    backgroundColor: CashPlayColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  shareBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  logoutBtn: {
    marginTop: 6,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#F87171', fontSize: 14, fontWeight: '700' },
});
